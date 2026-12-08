<?php

namespace App\Domain\Sourcing\Actions;

use App\Domain\Requests\Models\PurchaseRequestItem;
use App\Domain\Sourcing\Enums\QuotationStatus;
use App\Domain\Sourcing\Models\Quotation;
use App\Domain\Sourcing\Models\QuotationItem;
use App\Domain\Sourcing\Models\Rfq;
use App\Domain\Suppliers\Models\Supplier;

/**
 * Arma la vista del comparador: tarjetas por cotización y matriz artículo × proveedor.
 * No selecciona nada automáticamente (spec 005 · CA-6).
 */
class BuildComparison
{
    /** @return array<string, mixed> */
    public function handle(Rfq $rfq): array
    {
        $rfq->loadMissing(['purchaseRequest.items', 'suppliers', 'quotations.items', 'quotations.supplier', 'quotations.capturedBy']);
        $quotes = $rfq->quotations->sortBy(fn (Quotation $q) => (float) $q->total)->values();

        // Spec 071: la cotización de quien no pudo surtir no compite por mejor precio ni entrega.
        $competing = $quotes->reject(fn (Quotation $q) => $q->status === QuotationStatus::Withdrawn);
        $bestTotal = $competing->min(fn (Quotation $q) => (float) $q->total);
        $fastest = $competing->min('delivery_days');

        $cards = $quotes->map(function (Quotation $q) use ($bestTotal, $fastest) {
            $total = (float) $q->total;
            $diff = $bestTotal !== null ? $total - $bestTotal : 0;

            return [
                'quotation_id' => $q->id,
                'status' => $q->status->value,
                'supplier' => ['id' => $q->supplier->id, 'name' => $q->supplier->name, 'city' => $q->supplier->city],
                'subtotal' => $q->subtotal,
                'tax_rate' => $q->tax_rate,
                'tax' => $q->tax,
                'total' => $q->total,
                'delivery_days' => $q->delivery_days,
                'payment_terms' => $q->payment_terms,
                'valid_until' => $q->valid_until->toDateString(),
                'notes' => $q->notes,
                'submitted_at' => $q->created_at->toIso8601String(),
                'revised_at' => $q->revised_at?->toIso8601String(), // 021 · CA-5
                // 012 · CA-4
                'captured' => $q->captured_by_id !== null ? [
                    'by' => $q->capturedBy?->name, 'source' => $q->source?->value, 'source_label' => $q->source?->label(),
                    'attachment' => $q->attachment_path ? ['name' => $q->attachment_name] : null,
                ] : null,
                'badges' => $q->status === QuotationStatus::Withdrawn ? [] : array_values(array_filter([
                    abs($total - (float) $bestTotal) < 0.005 ? 'best_price' : null,
                    $q->delivery_days === $fastest ? 'fastest' : null,
                ])),
                'diff_vs_best' => number_format($diff, 2, '.', ''),
                'diff_pct' => $bestTotal > 0 ? round($diff / $bestTotal * 100, 1) : 0.0,
            ];
        });

        $competingIds = $competing->pluck('id')->all();
        $rows = $rfq->purchaseRequest->items->map(function (PurchaseRequestItem $item) use ($quotes, $competingIds) {
            $prices = $quotes->mapWithKeys(function (Quotation $q) use ($item) {
                /** @var QuotationItem|null $qi */
                $qi = $q->items->firstWhere('purchase_request_item_id', $item->id);

                return [$q->id => $qi ? ['unit_price' => $qi->unit_price, 'amount' => number_format((float) $qi->unit_price * (float) $item->quantity, 2, '.', ''), 'notes' => $qi->notes] : null];
            });
            $best = $prices->only($competingIds)->filter()->min(fn ($p) => (float) $p['unit_price']);

            return [
                'item_id' => $item->id,
                'description' => $item->description,
                'quantity' => $item->quantity,
                'unit' => $item->unit,
                'estimated_unit_price' => $item->estimated_unit_price,
                'prices' => $prices->map(fn ($p) => $p ? [...$p, 'is_best' => abs((float) $p['unit_price'] - (float) $best) < 0.005] : null),
            ];
        });

        $pending = $rfq->suppliers->filter(fn (Supplier $s) => ! $quotes->contains('supplier_id', $s->id))
            ->map(fn (Supplier $s) => ['id' => $s->id, 'name' => $s->name, 'status' => $s->getRelation('invite')->status->value, 'has_portal' => $s->has_portal])
            ->values();

        $estimated = (float) $rfq->purchaseRequest->total_estimated;

        return [
            'quotations' => $cards,
            'rows' => $rows,
            'pending_suppliers' => $pending,
            'summary' => [
                'invited' => $rfq->suppliers->count(),
                'received' => $quotes->count(),
                'best_total' => $bestTotal !== null ? number_format($bestTotal, 2, '.', '') : null,
                'estimated_total' => number_format($estimated * 1.16, 2, '.', ''),
                'spread' => $quotes->count() > 1 ? number_format((float) $quotes->max(fn ($q) => (float) $q->total) - $bestTotal, 2, '.', '') : null,
            ],
        ];
    }
}
