<?php

namespace App\Http\Requests\Companies;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rules\Password;

/** Spec 047 · CA-2: contraseña propia opcional; si falta, se genera una. */
class AssignPasswordRequest extends FormRequest
{
    use ManagesCompany;

    /** @return array<string, mixed> */
    public function rules(): array
    {
        return ['password' => ['nullable', 'string', Password::defaults()]];
    }
}
