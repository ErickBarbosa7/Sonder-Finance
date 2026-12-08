<?php

namespace App\Http\Controllers\Api\V1;

use App\Domain\Orders\Actions\IssueOrder;
use App\Domain\Orders\Actions\RegisterReceipt;
use App\Domain\Orders\Actions\RenderOrderPdf;
use App\Domain\Orders\Actions\ReopenOrder;
use App\Domain\Orders\Enums\OrderStatus;
use App\Domain\Orders\Models\PurchaseOrder;
use App\Domain\Sourcing\Models\Quotation;
use App\Domain\Sourcing\Models\Rfq;
use App\Http\Controllers\Concerns\SortsAndFiltersLists;
use App\Http\Controllers\Controller;
use App\Http\Resources\PurchaseOrderResource;
use App\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;
use Illuminate\Http\Response;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\Rule;

class PurchaseOrderController extends Controller
{
    use SortsAndFiltersLists;

    private function authorizeBuyer(Request $request): void
    {
        /** @var User $user */
        $user = $request->user();
        abort_unless($user->hasAnyRole(['admin', 'buyer']), 403, 'Solo compradores y administradores gestionan órdenes de compra.');
    }

    public function index(Request $request): AnonymousResourceCollection
    {
        $this->authorizeBuyer($request);
        $request->validate(['status' => ['nullable', Rule::enum(OrderStatus::class)], 'pending_receipt' => ['nullable', 'boolean'], ...$this->listRules()]);

        return PurchaseOrderResource::collection(
            $this->applyListFilters(PurchaseOrder::with(['supplier', 'purchaseRequest'])
                ->when($request->input('status'), fn ($q, $s) => $q->where('status', $s))
                // Specs 052 y 059: Recepciones solo muestra órdenes entregadas por el proveedor que aún tienen mercancía por recibir.
                ->when($request->boolean('pending_receipt'), fn ($q) => $q
                    ->where('status', OrderStatus::Delivered->value)
                    ->whereHas('items', fn ($i) => $i->whereColumn('received_quantity', '<', 'quantity'))),
                $request, DB::raw('(select name from suppliers where suppliers.id = purchase_orders.supplier_id) COLLATE "es-x-icu"'), 'total')
                ->paginate(20),
        );
    }

    public function store(Request $request, IssueOrder $issue): JsonResponse
    {
        $this->authorizeBuyer($request);

        if ($request->filled('quotation_id')) {
            $data = $request->validate([
                'quotation_id' => ['required', 'integer'],
                'notes' => ['nullable', 'string', 'max:2000'],
            ]);
            // La cotización debe ser de una RFQ de esta empresa.
            $rfqIds = Rfq::query()->select('id');
            $quotation = Quotation::whereIn('rfq_id', $rfqIds)->findOrFail($data['quotation_id']);
            $order = $issue->fromQuotation($quotation, $request->user(), $data['notes'] ?? null);
        } else {
            $data = $request->validate($this->directRules(true), $this->directMessages());
            /** @var array{purchase_request_id: int, supplier_id: int, tax_rate: numeric, delivery_days?: int|null, payment_terms: string, notes?: string|null, items: list<array{purchase_request_item_id: int, unit_price: numeric}>} $data */
            $order = $issue->direct($request->user(), $data);
        }

        return (new PurchaseOrderResource($this->loadDetail($order)))->response()->setStatusCode(201);
    }

    /** Spec 046 · CA-4: guarda la compra directa como borrador, con o sin proveedor. */
    public function storeDraft(Request $request, IssueOrder $issue): JsonResponse
    {
        $this->authorizeBuyer($request);
        $data = $request->validate($this->directRules(false), $this->directMessages());
        /** @var array{purchase_request_id: int, supplier_id?: int|null, tax_rate: numeric, delivery_days?: int|null, payment_terms: string, notes?: string|null, items: list<array{purchase_request_item_id: int, unit_price: numeric}>} $data */
        $order = $issue->saveDraft($request->user(), $data);

        return (new PurchaseOrderResource($this->loadDetail($order)))->response()->setStatusCode(201);
    }

    /** CA-5 */
    public function updateDraft(Request $request, PurchaseOrder $purchaseOrder, IssueOrder $issue): PurchaseOrderResource
    {
        $this->authorizeBuyer($request);
        $rules = $this->directRules(false);
        unset($rules['purchase_request_id']);
        /** @var array{supplier_id?: int|null, tax_rate: numeric, delivery_days?: int|null, payment_terms: string, notes?: string|null, items: list<array{purchase_request_item_id: int, unit_price: numeric}>} $data */
        $data = $request->validate($rules, $this->directMessages());

        return new PurchaseOrderResource($this->loadDetail($issue->updateDraft($purchaseOrder, $data)));
    }

    /** CA-6, CA-7 */
    public function issueDraft(Request $request, PurchaseOrder $purchaseOrder, IssueOrder $issue): PurchaseOrderResource
    {
        $this->authorizeBuyer($request);
        $data = $request->validate(['supplier_id' => ['nullable', 'integer']]);

        return new PurchaseOrderResource($this->loadDetail($issue->issueDraft($purchaseOrder, $request->user(), $data['supplier_id'] ?? null)));
    }

    /** CA-8 */
    public function destroyDraft(Request $request, PurchaseOrder $purchaseOrder, IssueOrder $issue): Response
    {
        $this->authorizeBuyer($request);
        $issue->deleteDraft($purchaseOrder);

        return response()->noContent();
    }

    public function show(Request $request, PurchaseOrder $purchaseOrder): PurchaseOrderResource
    {
        $this->authorizeBuyer($request);

        return new PurchaseOrderResource($this->loadDetail($purchaseOrder));
    }

    public function pdf(Request $request, PurchaseOrder $purchaseOrder, RenderOrderPdf $pdf): Response
    {
        $this->authorizeBuyer($request);

        return $pdf->download($purchaseOrder);
    }

    public function receive(Request $request, PurchaseOrder $purchaseOrder, RegisterReceipt $register): PurchaseOrderResource
    {
        $this->authorizeBuyer($request);
        $data = $request->validate([
            'notes' => ['nullable', 'string', 'max:1000'],
            'items' => ['required', 'array', 'min:1'],
            'items.*.purchase_order_item_id' => ['required', 'integer', 'distinct'],
            'items.*.quantity' => ['required', 'numeric', 'decimal:0,2', 'min:0'],
        ]);

        /** @var list<array{purchase_order_item_id: int, quantity: numeric}> $items */
        $items = $data['items'];
        $register->handle($purchaseOrder, $request->user(), $items, $data['notes'] ?? null);

        return new PurchaseOrderResource($this->loadDetail($purchaseOrder->refresh()));
    }

    /** Spec 006 · CA-8, CA-9: reabre una orden cerrada con motivo obligatorio. */
    public function reopen(Request $request, PurchaseOrder $purchaseOrder, ReopenOrder $reopen): PurchaseOrderResource
    {
        $this->authorizeBuyer($request);
        $data = $request->validate(
            [
                'reason' => ['required', 'string', 'min:3', 'max:300'],
                'items' => ['nullable', 'array'],
                'items.*.purchase_order_item_id' => ['required', 'integer', 'distinct'],
                'items.*.quantity' => ['required', 'numeric', 'decimal:0,2', 'min:0'],
            ],
            ['reason.required' => 'Escribe el motivo para reabrir la orden.', 'reason.min' => 'Escribe al menos 3 caracteres.'],
        );

        /** @var list<array{purchase_order_item_id: int, quantity: numeric}> $returns */
        $returns = $data['items'] ?? [];

        return new PurchaseOrderResource($this->loadDetail($reopen->handle($purchaseOrder, $request->user(), $data['reason'], $returns)));
    }

    /** @return array<string, mixed> */
    private function directRules(bool $supplierRequired): array
    {
        return [
            'purchase_request_id' => ['required', 'integer'],
            'supplier_id' => [$supplierRequired ? 'required' : 'nullable', 'integer'],
            'tax_rate' => ['required', 'numeric', 'in:0,8,16'],
            'delivery_days' => ['nullable', 'integer', 'between:0,365'],
            'payment_terms' => ['required', 'string', 'max:120'],
            'notes' => ['nullable', 'string', 'max:2000'],
            'items' => ['required', 'array', 'min:1'],
            'items.*.purchase_request_item_id' => ['required', 'integer', 'distinct'],
            'items.*.unit_price' => ['required', 'numeric', 'decimal:0,2', 'gt:0', 'max:99999999'],
        ];
    }

    /** @return array<string, string> */
    private function directMessages(): array
    {
        return [
            'supplier_id.required' => 'Elige un proveedor.',
            'items.*.unit_price.gt' => 'El precio debe ser mayor a 0.',
            'items.*.unit_price.required' => 'Escribe el precio.',
        ];
    }

    private function loadDetail(PurchaseOrder $order): PurchaseOrder
    {
        return $order->load(['supplier', 'purchaseRequest', 'quotation', 'replacedOrder', 'creator', 'items', 'receipts.items', 'receipts.receiver', 'statusHistory.user']);
    }
}
