<?php

namespace App\Http\Requests\Auth;

use App\Domain\Auth\Enums\ClientApp;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class LoginRequest extends FormRequest
{
    /** @return array<string, mixed> */
    public function rules(): array
    {
        return [
            'email' => ['required', 'email'],
            'password' => ['required', 'string'],
            'client' => ['required', Rule::enum(ClientApp::class)],
            'device_name' => ['nullable', 'string', 'max:100'],
        ];
    }
}
