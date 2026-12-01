<?php

namespace App\Http\Resources;

use App\Domain\Suppliers\Enums\SupplierCategory;
use App\Domain\Suppliers\Models\Supplier;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/**
 * Perfil de proveedor. Con `$public = true` oculta datos de contacto (RN-4).
 *
 * @mixin Supplier
 */
class SupplierResource extends JsonResource
{
    public bool $public = false;

    public static function publicView(Supplier $supplier): self
    {
        $r = new self($supplier);
        $r->public = true;

        return $r;
    }

    /** @return array<string, mixed> */
    public function toArray(Request $request): array
    {
        $link = $this->relationLoaded('link') ? $this->getRelation('link') : null;
        $linked = $link?->status?->value === 'active';
        $showContact = ! $this->public || $linked;

        return [
            'id' => $this->id,
            'name' => $this->name,
            'legal_name' => $this->legal_name,
            'city' => $this->city,
            'categories' => collect($this->categories)->map(fn (string $c) => [
                'value' => $c,
                'label' => SupplierCategory::tryFrom($c)?->label() ?? $c,
            ])->values(),
            'description' => $this->description,
            'rfc' => $this->when($showContact, $this->rfc),
            'email' => $this->when($showContact, $this->email),
            'phone' => $this->when($showContact, $this->phone),
            'address' => $this->when($showContact, $this->address),
            'contact_name' => $this->when(! $this->public || $linked, fn () => $this->users()->value('name')),
            'has_portal' => (bool) ($this->has_portal ?? true),
            'pending_activation' => $this->when(! $this->public || $linked, fn () => $this->pendingActivation()),
            'onboarded_by_us' => $this->onboarded_by_company_id !== null && $this->onboarded_by_company_id === app(\App\Support\Tenancy\CurrentCompany::class)->id(),
            'link' => $link ? [
                'status' => $link->status->value,
                'invited_at' => $link->invited_at?->toIso8601String(),
                'responded_at' => $link->responded_at?->toIso8601String(),
                'removed_at' => $link->removed_at?->toIso8601String(),
            ] : null,
        ];
    }
}
