<?php

namespace App\Http\Resources;

use App\Domain\Companies\Models\Company;
use App\Domain\Companies\Models\Department;
use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/** @mixin User */
class MeResource extends JsonResource
{
    /** @return array<string, mixed> */
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'name' => $this->name,
            'email' => $this->email,
            'phone' => $this->phone,
            'must_change_password' => (bool) $this->must_change_password,
            'type' => $this->type->value,
            'preferences' => $this->preferences,
            'supplier' => ($supplier = $this->supplier()) ? ['id' => $supplier->id, 'name' => $supplier->name] : null,
            'companies' => $this->activeCompanies()->map(fn (Company $company) => [
                'id' => $company->id,
                'name' => $company->name,
                'department' => ($dep = Department::withoutGlobalScopes()->find($company->getRelation('membership')->department_id))
                    ? ['id' => $dep->id, 'name' => $dep->name] : null,
                'roles' => $this->rolesIn($company),
            ])->values(),
        ];
    }
}
