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
        $company = $this->current->require();
        $request = PurchaseRequest::findOrFail($data['purchase_request_id']);

        $supplier = $company->suppliers()->where('company_supplier.status', LinkStatus::Active->value)
            ->where('suppliers.id', $data['supplier_id'])->first();
        if (! $supplier) {
            throw ValidationException::withMessages(['supplier_id' => 'Solo puedes comprar a proveedores activos de tu empresa.']);
        }

        $requestItems = $request->items()->get()->keyBy('id');
        $prices = collect($data['items'])->keyBy('purchase_request_item_id');
        if ($prices->keys()->sort()->values()->all() !== $requestItems->keys()->sort()->values()->all()) {
            throw ValidationException::withMessages(['items' => 'Escribe el precio de todos los artículos de la solicitud.']);
        }

        $items = $requestItems->map(fn ($ri) => [
            'purchase_request_item_id' => $ri->id,
            'description' => $ri->description,
            'quantity' => $ri->quantity,
            'unit' => $ri->unit,
            'unit_price' => $prices[$ri->id]['unit_price'],
        ])->values()->all();

        /** @var Supplier $supplier */
        return $this->issue($request, $supplier, $buyer, [
            'quotation_id' => null,
            'tax_rate' => $data['tax_rate'],
            'delivery_days' => $data['delivery_days'] ?? null,
            'payment_terms' => $data['payment_terms'],
            'notes' => $data['notes'] ?? null,
        ], $items);
    }

    /**
     * @param  array<string, mixed>  $header
     * @param  list<array{purchase_request_item_id: int, description: string, quantity: numeric, unit: string, unit_price: numeric}>  $items
     */
    private function issue(PurchaseRequest $request, Supplier $supplier, User $buyer, array $header, array $items): PurchaseOrder
    {
        $company = $this->current->require();
        if (! in_array($request->status, [RequestStatus::Approved, RequestStatus::InSourcing], true)) {
            throw InvalidTransition::between($request->status, RequestStatus::Ordered);
        }
        abort_if(PurchaseOrder::where('purchase_request_id', $request->id)->exists(), 409, 'Esta solicitud ya tiene orden de compra.');

        $order = DB::transaction(function () use ($company, $request, $supplier, $buyer, $header, $items) {
            $subtotal = 0.0;
            foreach ($items as &$item) {
                $item['amount'] = round((float) $item['quantity'] * (float) $item['unit_price'], 2);
                $subtotal += $item['amount'];
            }
            unset($item);
            $tax = round($subtotal * (float) $header['tax_rate'] / 100, 2);

            $order = PurchaseOrder::create([
                ...$header,
                'purchase_request_id' => $request->id,
                'supplier_id' => $supplier->id,
                'created_by' => $buyer->id,
                'folio' => Folio::next($company->id, 'OC'),
                'status' => OrderStatus::Issued,
                'subtotal' => $subtotal,
                'tax' => $tax,
                'total' => $subtotal + $tax,
            ]);
            $order->items()->createMany($items);
            $order->recordStatus(null, OrderStatus::Issued, $buyer);
            $request->transitionTo(RequestStatus::Ordered, $buyer, "Se emitió la orden {$order->folio}.");

            return $order;
        });

        Notification::send($supplier->activeUsers()->get(), (new AppNotification(
            'order_issued',
            "{$company->name} te envió la orden de compra {$order->folio}",
            ['Total: $'.number_format((float) $order->total, 2).' MXN.', 'Revísala y acéptala para comenzar.'],
            AppNotification::SUPPLIERS, "/ordenes/{$order->id}", $company->id,
        ))->withMail('Ver orden'));

        return $order;
    }
}
