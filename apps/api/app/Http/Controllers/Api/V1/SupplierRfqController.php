<?php

namespace App\Http\Controllers\Api\V1;

use App\Domain\Requests\Models\PurchaseRequestItem;
use App\Domain\Sourcing\Actions\SubmitQuotation;
use App\Domain\Sourcing\Enums\InviteStatus;
use App\Domain\Sourcing\Enums\QuotationStatus;
use App\Domain\Sourcing\Enums\RfqStatus;
use App\Domain\Sourcing\Models\Quotation;
use App\Domain\Sourcing\Models\QuotationItem;
use App\Domain\Sourcing\Models\Rfq;
use App\Http\Controllers\Controller;
use App\Support\Tenancy\CurrentSupplier;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

/** RFQ vistas por el proveedor. Solo las que recibió (CA-5). */
class SupplierRfqController extends Controller
{
    public function __construct(private CurrentSupplier $current) {}

    public function index(Request $request): JsonResponse
    {
        $supplier = $this->current->require();

        $rfqs = Rfq::withoutGlobalScopes()
            ->whereHas('suppliers', fn ($q) => $q->where('suppliers.id', $supplier->id))
            ->with(['company', 'purchaseRequest' => fn ($q) => $q->withoutGlobalScopes()->withCount('items'),
                'suppliers' => fn ($q) => $q->where('suppliers.id', $supplier->id),
                'quotations' => fn ($q) => $q->where('supplier_id', $supplier->id)])
            ->latest('id')
            ->get();

        return response()->json(['data' => $rfqs->map(fn (Rfq $r) => $this->summary($r))->values()]);
    }

    public function show(int $rfq): JsonResponse
    {
        $model = $this->find($rfq);
        $supplier = $this->current->require();

        $invite = $model->suppliers->first()?->getRelation('invite');
        if ($invite && $invite->status === InviteStatus::Invited) {
            $model->suppliers()->updateExistingPivot($supplier->id, ['status' => InviteStatus::Viewed->value, 'viewed_at' => now()]);
            $model->load(['suppliers' => fn ($q) => $q->where('suppliers.id', $supplier->id)]);
        }

        /** @var Quotation|null $quotation */
        $quotation = $model->quotations->first()?->load(['items', 'submitter']);
        $request = $model->purchaseRequest()->withoutGlobalScopes()->with('items')->firstOrFail();

        return response()->json(['data' => [
            ...$this->summary($model),
            'notes' => $model->notes,
            'request' => [
                'title' => $request->title,
                'justification' => $request->justification,
                'needed_by' => $request->needed_by->toDateString(),
                'items' => $request->items->map(fn (PurchaseRequestItem $i) => [
                    'id' => $i->id, 'description' => $i->description, 'quantity' => $i->quantity, 'unit' => $i->unit,
                ]),
            ],
            'quotation' => $quotation ? [
                'id' => $quotation->id,
                'status' => $quotation->status->value,
                'captured' => $quotation->captured_by_id !== null, // 012 · CA-5
                'by' => $quotation->captured_by_id === null ? $quotation->submitter?->name : null, // 023 · CA-2
                'revised_at' => $quotation->revised_at?->toIso8601String(), // 021 · CA-5
                'can_revise' => $this->canRevise($model, $quotation),
                'subtotal' => $quotation->subtotal,
                'tax_rate' => $quotation->tax_rate,
                'tax' => $quotation->tax,
                'total' => $quotation->total,
                'delivery_days' => $quotation->delivery_days,
                'payment_terms' => $quotation->payment_terms,
                'valid_until' => $quotation->valid_until->toDateString(),
                'notes' => $quotation->notes,
                'items' => $quotation->items->map(fn (QuotationItem $i) => [
                    'purchase_request_item_id' => $i->purchase_request_item_id, 'unit_price' => $i->unit_price, 'notes' => $i->notes,
                ]),
            ] : null,
        ]]);
    }

    public function submit(Request $request, int $rfq, SubmitQuotation $submit): JsonResponse
    {
        $model = $this->find($rfq);
        $data = $request->validate([
            'tax_rate' => ['required', 'numeric', 'in:0,8,16'],
            'delivery_days' => ['required', 'integer', 'between:0,365'],
            'payment_terms' => ['required', 'string', 'max:120'],
            'valid_until' => ['required', 'date', 'after_or_equal:today'],
            'notes' => ['nullable', 'string', 'max:1000'],
            'items' => ['required', 'array', 'min:1'],
            'items.*.purchase_request_item_id' => ['required', 'integer', 'distinct'],
            'items.*.unit_price' => ['required', 'numeric', 'decimal:0,2', 'gt:0', 'max:99999999'],
            'items.*.notes' => ['nullable', 'string', 'max:200'],
        ], [
            'items.*.unit_price.gt' => 'El precio debe ser mayor a 0.',
            'items.*.unit_price.required' => 'Escribe el precio.',
            'valid_until.after_or_equal' => 'La vigencia no puede ser anterior a hoy.',
        ]);

        /** @var array{tax_rate: numeric, delivery_days: int, payment_terms: string, valid_until: string, notes?: string|null, items: list<array{purchase_request_item_id: int, unit_price: numeric, notes?: string|null}>} $data */
        $quotation = $submit->handle($model, $this->current->require(), $request->user(), $data);

        return response()->json(['data' => ['id' => $quotation->id, 'total' => $quotation->total, 'status' => $quotation->status->value]], 201);
    }

    public function decline(int $rfq): JsonResponse
    {
        $model = $this->find($rfq);
        abort_if($model->quotations->isNotEmpty(), 409, 'Ya enviaste una cotización.');
        abort_unless($model->isAcceptingQuotes(), 409, 'Esta solicitud ya no acepta respuestas.');

        $model->suppliers()->updateExistingPivot($this->current->require()->id, [
            'status' => InviteStatus::Declined->value, 'responded_at' => now(),
        ]);

        return response()->json(['data' => ['status' => InviteStatus::Declined->value]]);
    }

    /** 021 · CA-5: corregible mientras esté enviada y la solicitud siga abierta (antes de la fecha límite, o abierta si la capturó compras). */
    private function canRevise(Rfq $rfq, Quotation $q): bool
    {
        return $q->status === QuotationStatus::Submitted
            && ($q->captured_by_id !== null ? $rfq->status === RfqStatus::Open : $rfq->isAcceptingQuotes());
    }

    private function find(int $id): Rfq
    {
        $supplier = $this->current->require();

        return Rfq::withoutGlobalScopes()
            ->whereHas('suppliers', fn ($q) => $q->where('suppliers.id', $supplier->id))
            ->with(['company', 'purchaseRequest' => fn ($q) => $q->withoutGlobalScopes()->withCount('items'),
                'suppliers' => fn ($q) => $q->where('suppliers.id', $supplier->id),
                'quotations' => fn ($q) => $q->where('supplier_id', $supplier->id)])
            ->findOrFail($id);
    }

    /** @return array<string, mixed> */
    private function summary(Rfq $r): array
    {
        $invite = $r->suppliers->first()?->getRelation('invite');
        $quote = $r->quotations->first();

        return [
            'id' => $r->id,
            'folio' => $r->folio,
            'status' => $r->status->value,
            'due_at' => $r->due_at->toIso8601String(),
            'created_at' => $r->created_at?->toIso8601String(),
            'accepting_quotes' => $r->isAcceptingQuotes(),
            'company' => ['id' => $r->company->id, 'name' => $r->company->name],
            'title' => $r->purchaseRequest->title,
            'items_count' => $r->purchaseRequest->items_count,
            'invite_status' => $invite?->status->value,
            'quotation' => $quote ? ['id' => $quote->id, 'status' => $quote->status->value, 'total' => $quote->total, 'captured' => $quote->captured_by_id !== null, 'revised_at' => $quote->revised_at?->toIso8601String(), 'can_revise' => $this->canRevise($r, $quote)] : null,
        ];
    }
}
