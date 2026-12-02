<?php

namespace App\Http\Requests\Suppliers;

use App\Domain\Suppliers\Support\Categories;
use App\Rules\PersonName;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rules\Password;

class RegisterSupplierRequest extends FormRequest
{
    protected function prepareForValidation(): void
    {
        $supplier = $this->input('supplier');
        if (is_array($supplier) && array_key_exists('categories', $supplier)) {
            $supplier['categories'] = Categories::normalize($supplier['categories']);
            $this->merge(['supplier' => $supplier]);
        }
    }

    /** @return array<string, mixed> */
    public function rules(): array
    {
        return [
            'user.name' => ['required', 'string', 'max:120', new PersonName],
            'user.email' => ['required', 'email', 'max:160', 'unique:users,email'],
            'user.password' => ['required', 'confirmed', Password::defaults()],
            ...SupplierProfileRules::rules('supplier.'),
        ];
    }

    /** @return array<string, string> */
    public function messages(): array
    {
        return [
            'user.email.unique' => 'Ya existe una cuenta con este correo. Inicia sesión.',
            ...SupplierProfileRules::messages('supplier.'),
        ];
    }
}
