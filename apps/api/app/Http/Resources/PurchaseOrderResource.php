<?php

namespace App\Http\Resources;

use App\Domain\Orders\Enums\OrderDeclineReason;
use App\Domain\Orders\Models\PurchaseOrder;
use App\Domain\Orders\Models\PurchaseOrderItem;
use App\Domain\Orders\Models\Receipt;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/** @mixin PurchaseOrder */
class PurchaseOrderResource extends JsonResource
{
    /** @return array<string, mixed> */
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'folio' => $this->folio,
            'status' => $this->status->value,
            'next_supplier_status' => $this->status->nextForSupplier()?->value,
            'subtotal' => $this->subtotal,
            'tax_rate' => $this->tax_rate,
            'tax' => $this->tax,
            'total' => $this->total,
            'delivery_days' => $this->delivery_days,
            'payment_terms' => $this->payment_terms,
            'notes' => $this->notes,
            'quotation_id' => $this->quotation_id,
            // Spec 071
            'decline' => $this->decline_reason ? [
                'reason' => $this->decline_reason,
                'reason_label' => OrderDeclineReason::from($this->decline_reason)->label(),
                'note' => $this->decline_note,
            ] : null,
            'rfq_id' => $this->whenLoaded('quotation', fn () => $this->quotation?->rfq_id),
            'replaces_order' => $this->whenLoaded('replacedOrder', fn () => $this->replacedOrder ? ['id' => $this->replacedOrder->id, 'folio' => $this->replacedOrder->folio] : null),
            'created_at' => $this->created_at->toIso8601String(),
            'company' => $this->whenLoaded('company', fn () => ['id' => $this->company->id, 'name' => $this->company->name]),
            'supplier' => $this->whenLoaded('supplier', fn () => $this->supplier ? ['id' => $this->supplier->id, 'name' => $this->supplier->name] : null),
            'purchase_request' => $this->whenLoaded('purchaseRequest', fn () => [
                'id' => $this->purchaseRequest->id,
                'folio' => $this->purchaseRequest->folio,
                'title' => $this->purchaseRequest->title,
                'needed_by' => $this->purchaseRequest->needed_by->toDateString(),
            ]),
            'creator' => $this->whenLoaded('creator', fn () => ['id' => $this->creator->id, 'name' => $this->creator->name]),
            'items' => $this->whenLoaded('items', fn () => $this->items->map(fn (PurchaseOrderItem $i) => [
                'id' => $i->id,
                'purchase_request_item_id' => $i->purchase_request_item_id,
                'description' => $i->description,
                'quantity' => $i->quantity,
                'unit' => $i->unit,
                'unit_price' => $i->unit_price,
                'amount' => $i->amount,
                'received_quantity' => $i->received_quantity,
                'pending_quantity' => number_format($i->pending(), 2, '.', ''),
            ])),
            'receipts' => $this->whenLoaded('receipts', fn () => $this->receipts->map(fn (Receipt $r) => [
                'id' => $r->id,
                'status' => $r->status->value,
                'notes' => $r->notes,
                'by' => $r->receiver?->name,
                'at' => $r->created_at->toIso8601String(),
                'items' => $r->items->map(fn ($ri) => ['purchase_order_item_id' => $ri->purchase_order_item_id, 'quantity' => $ri->quantity]),
            ])),
            'timeline' => $this->whenLoaded('statusHistory', fn () => $this->statusHistory->map(fn ($h) => [
                'status' => $h->to_status, 'by' => $h->user?->name, 'comment' => $h->comment, 'at' => $h->created_at->toIso8601String(),
            ])),
        ];
    }
}
