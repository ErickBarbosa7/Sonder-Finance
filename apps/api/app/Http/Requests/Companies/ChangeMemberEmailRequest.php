<?php

namespace App\Http\Requests\Companies;

use Illuminate\Foundation\Http\FormRequest;

/** Spec 047 · CA-8. */
class ChangeMemberEmailRequest extends FormRequest
{
    use ManagesCompany;

    /** @return array<string, mixed> */
    public function rules(): array
    {
        return ['email' => ['required', 'email', 'max:160']];
    }
}
