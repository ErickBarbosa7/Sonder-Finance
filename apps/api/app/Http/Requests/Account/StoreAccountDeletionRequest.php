<?php

namespace App\Http\Requests\Account;

use App\Rules\PersonName;
use Illuminate\Foundation\Http\FormRequest;

/** Spec 040 · CA-8: datos mínimos para atender una baja de cuenta. */
class StoreAccountDeletionRequest extends FormRequest
{
    protected function prepareForValidation(): void
    {
        if (is_string($this->input('email'))) {
            $this->merge(['email' => strtolower(trim($this->input('email')))]);
        }
    }

    /** @return array<string, mixed> */
    public function rules(): array
    {
        return [
            'name' => ['required', 'string', 'max:120', new PersonName],
            'email' => ['required', 'email', 'max:160'],
            'company' => ['nullable', 'string', 'max:160'],
            'reason' => ['nullable', 'string', 'max:1000'],
        ];
    }

    /** @return array<string, string> */
    public function messages(): array
    {
        return [
            'name.required' => 'Escribe tu nombre.',
            'email.required' => 'Escribe el correo de tu cuenta.',
            'email.email' => 'El correo no tiene un formato válido.',
        ];
    }
}
