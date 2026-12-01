<?php

namespace App\Http\Requests\Suppliers;

use App\Support\Tenancy\CurrentSupplier;
use Illuminate\Foundation\Http\FormRequest;

class UpdateSupplierProfileRequest extends FormRequest
{
    /** @return array<string, mixed> */
    public function rules(): array
    {
        return SupplierProfileRules::rules('', app(CurrentSupplier::class)->require()->id);
    }

    /** @return array<string, string> */
    public function messages(): array
    {
        return SupplierProfileRules::messages();
    }
}
