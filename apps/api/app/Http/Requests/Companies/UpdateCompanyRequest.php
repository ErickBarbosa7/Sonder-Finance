<?php

namespace App\Http\Requests\Companies;

use App\Rules\MexicanPhone;
use App\Domain\Suppliers\Support\Categories;
use Illuminate\Foundation\Http\FormRequest;

class UpdateCompanyRequest extends FormRequest
{
    use ManagesCompany;

    protected function prepareForValidation(): void
    {
        if ($this->has('directory_categories')) {
            $this->merge(['directory_categories' => Categories::normalize($this->input('directory_categories'))]);
        }
    }

    /** @return array<string, mixed> */
    public function rules(): array
    {
        return [
            'name' => ['required', 'string', 'max:120'],
            'legal_name' => ['nullable', 'string', 'max:200'],
            'rfc' => ['nullable', 'string', 'regex:/^[A-ZÑ&]{3,4}\d{6}[A-Z\d]{3}$/i'],
            'address' => ['nullable', 'string', 'max:255'],
            'phone' => ['nullable', 'string', new MexicanPhone],
            // Spec 028 · CA-1: datos que ven los proveedores. Solo se envían los que cambian.
            'city' => ['sometimes', 'nullable', 'string', 'max:80'],
            'directory_visible' => ['sometimes', 'boolean'],
            'directory_description' => ['sometimes', 'nullable', 'string', 'max:300'],
            'directory_categories' => ['sometimes', 'array', 'max:12'],
            'directory_categories.*' => Categories::itemRules(),
        ];
    }

    /** CA-1: para aparecer ante los proveedores hay que decir qué compra la empresa. */
    public function after(): array
    {
        return [function (\Illuminate\Validation\Validator $v) {
            if (! $this->boolean('directory_visible')) {
                return;
            }
            $company = app(\App\Support\Tenancy\CurrentCompany::class)->require();
            $categories = $this->has('directory_categories') ? $this->input('directory_categories') : $company->directory_categories;
            $description = $this->has('directory_description') ? $this->input('directory_description') : $company->directory_description;
            if (empty($categories)) {
                $v->errors()->add('directory_categories', 'Elige al menos una categoría de lo que compras.');
            }
            if (blank($description)) {
                $v->errors()->add('directory_description', 'Cuéntales en una frase qué compras.');
            }
        }];
    }

    /** @return array<string, string> */
    public function messages(): array
    {
        return ['rfc.regex' => 'El RFC no tiene un formato válido.', ...Categories::messages('directory_categories.*')];
    }
}
