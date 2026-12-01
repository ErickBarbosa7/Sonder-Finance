<?php

namespace App\Http\Requests\Suppliers;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rules\Password;

class RegisterSupplierRequest extends FormRequest
{
    /** @return array<string, mixed> */
    public function rules(): array
    {
        return [
            'user.name' => ['required', 'string', 'max:120'],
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
