<?php

namespace App\Http\Requests\Auth;

use App\Domain\Auth\Enums\TextSizePreference;
use App\Domain\Auth\Enums\ThemePreference;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

/** Spec 051 · CA-1: preferencias de interfaz del usuario. */
class UpdatePreferencesRequest extends FormRequest
{
    /** @return array<string, mixed> */
    public function rules(): array
    {
        return [
            'theme' => ['required', Rule::enum(ThemePreference::class)],
            'text_size' => ['required', Rule::enum(TextSizePreference::class)],
        ];
    }
}
