<?php

namespace App\Http\Requests\Suppliers;

use App\Support\Tenancy\CurrentSupplier;
use App\Domain\Suppliers\Support\Categories;
use Illuminate\Foundation\Http\FormRequest;

class UpdateSupplierProfileRequest extends FormRequest
{
    protected function prepareForValidation(): void
    {
        if ($this->has('categories')) {
            $this->merge(['categories' => Categories::normalize($this->input('categories'))]);
        }
    }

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
