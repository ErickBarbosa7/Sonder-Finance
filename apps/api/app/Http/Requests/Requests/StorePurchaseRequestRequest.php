<?php

namespace App\Http\Requests\Requests;

use App\Domain\Requests\Enums\Priority;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class StorePurchaseRequestRequest extends FormRequest
{
    /** @return array<string, mixed> */
    public function rules(): array
    {
        return [
            'title' => ['required', 'string', 'max:160'],
            'justification' => ['nullable', 'string', 'max:2000'],
            'priority' => ['required', Rule::enum(Priority::class)],
            'needed_by' => ['required', 'date', 'after_or_equal:today'],
            'items' => ['required', 'array', 'min:1', 'max:50'],
            'items.*.description' => ['required', 'string', 'max:200'],
            'items.*.quantity' => ['required', 'numeric', 'gt:0', 'max:9999999'],
            'items.*.unit' => ['required', 'string', 'max:20'],
            'items.*.estimated_unit_price' => ['nullable', 'numeric', 'gte:0'],
        ];
    }

    /** @return array<string, string> */
    public function messages(): array
    {
        return [
            'items.required' => 'Agrega al menos un artículo.',
            'items.min' => 'Agrega al menos un artículo.',
            'items.*.quantity.gt' => 'La cantidad debe ser mayor a 0.',
            'items.*.description.required' => 'Describe el artículo.',
            'needed_by.after_or_equal' => 'La fecha requerida no puede ser anterior a hoy.',
        ];
    }
}
