<?php

namespace App\Http\Requests\Suppliers;

use App\Domain\Suppliers\Support\Categories;
use App\Rules\MexicanPhone;
use App\Rules\PersonName;
use Illuminate\Foundation\Http\FormRequest;

/** Spec 010 · CA-1, CA-7. RFC and email uniqueness are checked in OnboardSupplier with friendlier messages. */
class OnboardSupplierRequest extends FormRequest
{
    public function authorize(): bool
    {
        return (bool) $this->user()?->hasAnyRole(['admin', 'buyer']);
    }

    protected function prepareForValidation(): void
    {
        if ($this->has('categories')) {
            $this->merge(['categories' => Categories::normalize($this->input('categories'))]);
        }
    }

    /** @return array<string, mixed> */
    public function rules(): array
    {
        return [
            'name' => ['required', 'string', 'max:120'],
            'legal_name' => ['required', 'string', 'max:200'],
            'rfc' => ['required', 'string', 'regex:'.SupplierProfileRules::RFC_REGEX],
            'contact_name' => ['required_unless:no_access,true', 'nullable', 'string', 'max:120', new PersonName],
            'no_access' => ['sometimes', 'boolean'],
            'deliver_password' => ['sometimes', 'boolean'], // spec 053 · CA-11
            'email' => ['required_unless:no_access,true', 'nullable', 'email', 'max:160'],
            'phone' => ['nullable', 'string', new MexicanPhone],
            'city' => ['nullable', 'string', 'max:80'],
            'categories' => ['required', 'array', 'min:1', 'max:6'],
            'categories.*' => Categories::itemRules(),
        ];
    }

    /** @return array<string, string> */
    public function messages(): array
    {
        return [
            'rfc.regex' => 'El RFC no tiene un formato válido.',
            'categories.required' => 'Elige al menos una categoría.',
            'categories.min' => 'Elige al menos una categoría.',
            ...Categories::messages('categories.*'),
        ];
    }
}
