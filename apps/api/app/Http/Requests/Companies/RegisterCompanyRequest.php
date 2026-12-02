<?php

namespace App\Http\Requests\Companies;

use App\Http\Requests\Suppliers\SupplierProfileRules;
use App\Rules\PersonName;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rules\Password;

/** Spec 019 · CA-1, CA-3. */
class RegisterCompanyRequest extends FormRequest
{
    /** Correos sin distinción de mayúsculas: evita duplicados que la base sí distinguiría. */
    protected function prepareForValidation(): void
    {
        $user = (array) $this->input('user', []);
        if (isset($user['email']) && is_string($user['email'])) {
            $this->merge(['user' => [...$user, 'email' => strtolower(trim($user['email']))]]);
        }
    }

    /** @return array<string, mixed> */
    public function rules(): array
    {
        return [
            'company.name' => ['required', 'string', 'max:160'],
            'company.rfc' => ['nullable', 'string', 'regex:'.SupplierProfileRules::RFC_REGEX],
            'user.name' => ['required', 'string', 'max:120', new PersonName],
            'user.email' => ['required', 'email', 'max:160', 'unique:users,email'],
            'user.password' => ['required', 'confirmed', Password::defaults()],
        ];
    }

    /** @return array<string, string> */
    public function messages(): array
    {
        return [
            'company.name.required' => 'Escribe el nombre de tu empresa.',
            'company.rfc.regex' => 'El RFC no tiene un formato válido.',
            'user.name.required' => 'Escribe tu nombre.',
            'user.email.unique' => 'Ya existe una cuenta con este correo. Inicia sesión.',
            'user.password.confirmed' => 'Las contraseñas no coinciden.',
        ];
    }
}
