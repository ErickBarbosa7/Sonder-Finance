<?php

namespace App\Http\Resources;

use App\Domain\Companies\Models\Company;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/** @mixin Company */
class CompanyResource extends JsonResource
{
    /** @return array<string, mixed> */
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'name' => $this->name,
            'legal_name' => $this->legal_name,
            'rfc' => $this->rfc,
            'address' => $this->address,
            'city' => $this->city,
            'phone' => $this->phone,
            'directory_visible' => $this->directory_visible,
            'directory_description' => $this->directory_description,
            'directory_categories' => $this->directory_categories ?? [],
        ];
    }
}
