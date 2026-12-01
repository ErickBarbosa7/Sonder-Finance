<?php

namespace App\Http\Resources;

use App\Domain\Requests\Models\PurchaseRequest;
use App\Domain\Requests\Models\PurchaseRequestItem;
use App\Support\Status\StatusHistory;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/** @mixin PurchaseRequest */
class PurchaseRequestResource extends JsonResource
{
    /** @return array<string, mixed> */
    public function toArray(Request $request): array
    {
        $user = $request->user();

        return [
            'id' => $this->id,
            'folio' => $this->folio,
            'title' => $this->title,
            'justification' => $this->justification,
            'priority' => $this->priority->value,
            'status' => $this->status->value,
            'purchase_order_id' => $this->whenLoaded('purchaseOrder', fn () => $this->purchaseOrder?->id),
            'needed_by' => $this->needed_by->toDateString(),
            'total_estimated' => $this->total_estimated,
            'created_at' => $this->created_at->toIso8601String(),
            'requester' => $this->whenLoaded('requester', fn () => ['id' => $this->requester->id, 'name' => $this->requester_name ?? $this->requester->name]),
            'created_by' => $this->whenLoaded('createdBy', fn () => $this->createdBy ? ['id' => $this->createdBy->id, 'name' => $this->createdBy->name] : null),
            'department' => $this->whenLoaded('department', fn () => $this->department ? ['id' => $this->department->id, 'name' => $this->department->name] : null),
            'items_count' => $this->whenCounted('items'),
            'items' => $this->whenLoaded('items', fn () => $this->items->map(fn (PurchaseRequestItem $i) => [
                'id' => $i->id,
                'description' => $i->description,
                'quantity' => $i->quantity,
                'unit' => $i->unit,
                'estimated_unit_price' => $i->estimated_unit_price,
            ])),
            'timeline' => $this->whenLoaded('statusHistory', fn () => $this->statusHistory->map(fn (StatusHistory $h) => [
                'status' => $h->to_status,
                'by' => $h->user?->name,
                'comment' => $h->comment,
                'at' => $h->created_at->toIso8601String(),
            ])),
            'can' => $user ? [
                'decide' => $this->status->value === 'pending' && $user->can('decide', $this->resource),
                'cancel' => $user->can('cancel', $this->resource),
            ] : null,
        ];
    }
}
