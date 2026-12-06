<?php

namespace App\Http\Resources;

use App\Domain\Companies\Models\Membership;
use App\Models\User;
use App\Support\Tenancy\CurrentCompany;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/** @mixin User */
class CompanyUserResource extends JsonResource
{
    /** @return array<string, mixed> */
    public function toArray(Request $request): array
    {
        /** @var Membership $membership */
        $membership = $this->getRelation('membership');

        return [
            'id' => $this->id,
            'name' => $this->name,
            'email' => $this->email,
            'phone' => $this->phone,
            'department' => $membership->department ? [
                'id' => $membership->department->id,
                'name' => $membership->department->name,
            ] : null,
            'roles' => $this->rolesIn(app(CurrentCompany::class)->require()),
            'is_active' => $membership->is_active,
            'pending' => $this->email_verified_at === null,
        ];
    }
}
