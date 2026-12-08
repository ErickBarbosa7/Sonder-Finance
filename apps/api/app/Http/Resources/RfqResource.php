<?php

namespace App\Http\Resources;

use App\Domain\Sourcing\Models\Rfq;
use App\Domain\Suppliers\Models\Supplier;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/** @mixin Rfq */
class RfqResource extends JsonResource
{
    /** @return array<string, mixed> */
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'folio' => $this->folio,
            'status' => $this->status->value,
            'due_at' => $this->due_at->toIso8601String(),
            'accepting_quotes' => $this->isAcceptingQuotes(),
            'notes' => $this->notes,
            'created_at' => $this->created_at->toIso8601String(),
            'awarded_quotation_id' => $this->awarded_quotation_id,
            'purchase_request' => $this->whenLoaded('purchaseRequest', fn () => [
                'id' => $this->purchaseRequest->id,
                'folio' => $this->purchaseRequest->folio,
                'status' => $this->purchaseRequest->status->value, // 074 · CA-2
                'title' => $this->purchaseRequest->title,
                'priority' => $this->purchaseRequest->priority->value,
                'needed_by' => $this->purchaseRequest->needed_by->toDateString(),
                'total_estimated' => $this->purchaseRequest->total_estimated,
                'purchase_order_id' => $this->purchaseRequest->relationLoaded('purchaseOrder') ? $this->purchaseRequest->purchaseOrder?->id : null,
            ]),
            'creator' => $this->whenLoaded('creator', fn () => ['id' => $this->creator->id, 'name' => $this->creator->name]),
            'suppliers' => $this->whenLoaded('suppliers', fn () => $this->suppliers->map(fn (Supplier $s) => [
                'id' => $s->id,
                'name' => $s->name,
                'status' => $s->getRelation('invite')->status->value,
            ])),
            'invited_count' => $this->whenCounted('suppliers'),
            'quotations_count' => $this->whenCounted('quotations'),
            'timeline' => $this->whenLoaded('statusHistory', fn () => $this->statusHistory->map(fn ($h) => [
                'status' => $h->to_status, 'by' => $h->user?->name, 'comment' => $h->comment, 'at' => $h->created_at->toIso8601String(),
            ])),
        ];
    }
}
