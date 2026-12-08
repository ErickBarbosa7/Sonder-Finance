<?php

namespace App\Domain\Orders\Actions;

use App\Domain\Orders\Enums\OrderStatus;
use App\Domain\Orders\Models\PurchaseOrder;
use App\Domain\Requests\Enums\RequestStatus;
use App\Domain\Requests\Models\PurchaseRequest;
use App\Domain\Sourcing\Enums\QuotationStatus;
use App\Domain\Sourcing\Models\Quotation;
use App\Domain\Suppliers\Enums\LinkStatus;
use App\Domain\Suppliers\Models\Supplier;
use App\Models\User;
use App\Support\Folio\Folio;
use App\Support\Notifications\AppNotification;
use App\Support\Status\InvalidTransition;
use App\Support\Tenancy\CurrentCompany;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Notification;
use Illuminate\Validation\ValidationException;

/** Genera la OC desde la cotización seleccionada (CA-1) o como compra directa (CA-2). */
class IssueOrder
{
    public function __construct(private CurrentCompany $current) {}

    public function fromQuotation(Quotation $quotation, User $buyer, ?string $notes): PurchaseOrder
    {
        abort_unless($quotation->status === QuotationStatus::Selected, 409, 'Solo se genera la OC desde la cotización elegida.');
        $request = $quotation->rfq->purchaseRequest()->firstOrFail();
        $quotation->load('items');
        $requestItems = $request->items()->get()->keyBy('id');

        $items = $quotation->items->map(function ($qi) use ($requestItems) {
            $ri = $requestItems->get($qi->purchase_request_item_id);

            return [
                'purchase_request_item_id' => $qi->purchase_request_item_id,
                'description' => $ri->description,
                'quantity' => $qi->quantity,
                'unit' => $ri->unit,
                'unit_price' => $qi->unit_price,
            ];
        })->all();

        return $this->issue($request, $quotation->supplier()->firstOrFail(), $buyer, [
            'quotation_id' => $quotation->id,
            'tax_rate' => $quotation->tax_rate,
            'delivery_days' => $quotation->delivery_days,
            'payment_terms' => $quotation->payment_terms,
            'notes' => $notes,
        ], $items);
    }

    /**
     * @param  array{purchase_request_id: int, supplier_id: int, tax_rate: numeric, delivery_days?: int|null, payment_terms: string, notes?: string|null, items: list<array{purchase_request_item_id: int, unit_price: numeric}>}  $data
     */
    public function direct(User $buyer, array $data): PurchaseOrder
    {
        $request = PurchaseRequest::findOrFail($data['purchase_request_id']);
        $supplier = $this->activeSupplier($data['supplier_id']);

        return $this->issue($request, $supplier, $buyer, $this->directHeader($data), $this->directItems($request, $data['items']));
    }

    /**
     * Spec 046 · CA-4: guarda la compra directa sin proveedor ni folio; la solicitud no cambia.
     *
     * @param  array{purchase_request_id: int, supplier_id?: int|null, tax_rate: numeric, delivery_days?: int|null, payment_terms: string, notes?: string|null, items: list<array{purchase_request_item_id: int, unit_price: numeric}>}  $data
     */
    public function saveDraft(User $buyer, array $data): PurchaseOrder
    {
        $request = PurchaseRequest::findOrFail($data['purchase_request_id']);
        $this->requireOrderable($request);
        $supplier = ! empty($data['supplier_id']) ? $this->activeSupplier($data['supplier_id']) : null;

        $calc = $this->totals($this->directItems($request, $data['items']), (float) $data['tax_rate']);

        return DB::transaction(function () use ($request, $supplier, $buyer, $data, $calc) {
            $order = PurchaseOrder::create([
                'purchase_request_id' => $request->id,
                'supplier_id' => $supplier?->id,
                'created_by' => $buyer->id,
                'folio' => null,
                'status' => OrderStatus::Draft,
                ...$this->directHeader($data),
                ...$calc['header'],
            ]);
            $order->items()->createMany($calc['items']);
            $order->recordStatus(null, OrderStatus::Draft, $buyer);

            return $order;
        });
    }

    /**
     * CA-5: edita un borrador (precios, IVA, condiciones y proveedor).
     *
     * @param  array{supplier_id?: int|null, tax_rate: numeric, delivery_days?: int|null, payment_terms: string, notes?: string|null, items: list<array{purchase_request_item_id: int, unit_price: numeric}>}  $data
     */
    public function updateDraft(PurchaseOrder $order, array $data): PurchaseOrder
    {
        $this->requireDraft($order);
        $request = $order->purchaseRequest()->firstOrFail();
        $supplier = ! empty($data['supplier_id']) ? $this->activeSupplier($data['supplier_id']) : null;
        $calc = $this->totals($this->directItems($request, $data['items']), (float) $data['tax_rate']);

        return DB::transaction(function () use ($order, $supplier, $data, $calc) {
            $order->update(['supplier_id' => $supplier?->id, ...$this->directHeader($data), ...$calc['header']]);
            $order->items()->delete();
            $order->items()->createMany($calc['items']);

            return $order->refresh();
        });
    }

    /** CA-6, CA-7: emite el borrador; asigna folio hasta este momento (RN-3). */
    public function issueDraft(PurchaseOrder $order, User $buyer, ?int $supplierId): PurchaseOrder
    {
        $this->requireDraft($order);
        $id = $supplierId ?? $order->supplier_id;
        if (! $id) {
            throw ValidationException::withMessages(['supplier_id' => 'Elige un proveedor para emitir la orden.']);
        }
        $supplier = $this->activeSupplier($id);
        $request = $order->purchaseRequest()->firstOrFail();
        if (! in_array($request->status, [RequestStatus::Approved, RequestStatus::InSourcing], true)) {
            throw InvalidTransition::between($request->status, RequestStatus::Ordered);
        }
        $company = $this->current->require();

        DB::transaction(function () use ($order, $supplier, $buyer, $request, $company) {
            $order->update(['supplier_id' => $supplier->id, 'folio' => Folio::next($company->id, 'OC'), 'replaces_order_id' => $this->declinedOrderId($request)]);
            $order->transitionTo(OrderStatus::Issued, $buyer);
            $request->transitionTo(RequestStatus::Ordered, $buyer, "Se emitió la orden {$order->folio}.");
        });

        $this->notifySupplier($supplier, $order->refresh());

        return $order;
    }

    /** CA-8: solo se elimina un borrador. */
    public function deleteDraft(PurchaseOrder $order): void
    {
        $this->requireDraft($order);
        DB::transaction(function () use ($order) {
            $order->statusHistory()->delete();
            $order->delete();
        });
    }

    /** Spec 071 · CA-8: la orden nueva queda ligada a la que el proveedor no pudo surtir. */
    private function declinedOrderId(PurchaseRequest $request): ?int
    {
        return PurchaseOrder::where('purchase_request_id', $request->id)->where('status', OrderStatus::Declined->value)->max('id');
    }

    private function requireDraft(PurchaseOrder $order): void
    {
        abort_unless($order->status === OrderStatus::Draft, 409, 'Solo se puede modificar una orden en borrador.');
    }

    private function activeSupplier(int $id): Supplier
    {
        $supplier = $this->current->require()->suppliers()->where('company_supplier.status', LinkStatus::Active->value)
            ->where('suppliers.id', $id)->first();
        if (! $supplier) {
            throw ValidationException::withMessages(['supplier_id' => 'Solo puedes comprar a proveedores activos de tu empresa.']);
        }

        return $supplier;
    }

    private function requireOrderable(PurchaseRequest $request): void
    {
        if (! in_array($request->status, [RequestStatus::Approved, RequestStatus::InSourcing], true)) {
            throw InvalidTransition::between($request->status, RequestStatus::Ordered);
        }
        abort_if($request->purchaseOrder()->exists(), 409, 'Esta solicitud ya tiene orden de compra.');
    }

    /**
     * @param  array<string, mixed>  $data
     * @return array<string, mixed>
     */
    private function directHeader(array $data): array
    {
        return [
            'quotation_id' => null,
            'tax_rate' => $data['tax_rate'],
            'delivery_days' => $data['delivery_days'] ?? null,
            'payment_terms' => $data['payment_terms'],
            'notes' => $data['notes'] ?? null,
        ];
    }

    /**
     * @param  list<array{purchase_request_item_id: int, unit_price: numeric}>  $priced
     * @return list<array{purchase_request_item_id: int, description: string, quantity: numeric, unit: string, unit_price: numeric}>
     */
    private function directItems(PurchaseRequest $request, array $priced): array
    {
        $requestItems = $request->items()->get()->keyBy('id');
        $prices = collect($priced)->keyBy('purchase_request_item_id');
        if ($prices->keys()->sort()->values()->all() !== $requestItems->keys()->sort()->values()->all()) {
            throw ValidationException::withMessages(['items' => 'Escribe el precio de todos los artículos de la solicitud.']);
        }

        return $requestItems->map(fn ($ri) => [
            'purchase_request_item_id' => $ri->id,
            'description' => $ri->description,
            'quantity' => $ri->quantity,
            'unit' => $ri->unit,
            'unit_price' => $prices[$ri->id]['unit_price'],
        ])->values()->all();
    }

    /**
     * @param  list<array<string, mixed>>  $items
     * @return array{items: list<array<string, mixed>>, header: array{subtotal: float, tax: float, total: float}}
     */
    private function totals(array $items, float $taxRate): array
    {
        $subtotal = 0.0;
        foreach ($items as &$item) {
            $item['amount'] = round((float) $item['quantity'] * (float) $item['unit_price'], 2);
            $subtotal += $item['amount'];
        }
        unset($item);
        $tax = round($subtotal * $taxRate / 100, 2);

        return ['items' => $items, 'header' => ['subtotal' => $subtotal, 'tax' => $tax, 'total' => $subtotal + $tax]];
    }

    /**
     * @param  array<string, mixed>  $header
     * @param  list<array{purchase_request_item_id: int, description: string, quantity: numeric, unit: string, unit_price: numeric}>  $items
     */
    private function issue(PurchaseRequest $request, Supplier $supplier, User $buyer, array $header, array $items): PurchaseOrder
    {
        $company = $this->current->require();
        $this->requireOrderable($request);

        $order = DB::transaction(function () use ($company, $request, $supplier, $buyer, $header, $items) {
            $calc = $this->totals($items, (float) $header['tax_rate']);

            $order = PurchaseOrder::create([
                ...$header,
                'purchase_request_id' => $request->id,
                'supplier_id' => $supplier->id,
                'created_by' => $buyer->id,
                'folio' => Folio::next($company->id, 'OC'),
                'replaces_order_id' => $this->declinedOrderId($request),
                'status' => OrderStatus::Issued,
                ...$calc['header'],
            ]);
            $order->items()->createMany($calc['items']);
            $order->recordStatus(null, OrderStatus::Issued, $buyer);
            $request->transitionTo(RequestStatus::Ordered, $buyer, "Se emitió la orden {$order->folio}.");

            return $order;
        });

        $this->notifySupplier($supplier, $order);

        return $order;
    }

    private function notifySupplier(Supplier $supplier, PurchaseOrder $order): void
    {
        $company = $this->current->require();
        Notification::send($supplier->activeUsers()->get(), (new AppNotification(
            'order_issued',
            "{$company->name} te envió la orden de compra {$order->folio}",
            ['Total: $'.number_format((float) $order->total, 2).' MXN.', 'Revísala y acéptala para comenzar.'],
            AppNotification::SUPPLIERS, "/ordenes/{$order->id}", $company->id,
        ))->withMail('Ver orden'));
    }
}
