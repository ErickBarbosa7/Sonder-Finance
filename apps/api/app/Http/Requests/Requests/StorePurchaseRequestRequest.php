<?php

namespace App\Http\Requests\Requests;

use App\Domain\Requests\Enums\Priority;
use App\Support\Units\Unit;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;
use Illuminate\Validation\Validator;

class StorePurchaseRequestRequest extends FormRequest
{
    /** Spec 015 · CA-7: solo admin o buyer capturan a nombre de otra persona. */
    public function authorize(): bool
    {
        $onBehalf = $this->filled('requester_id') && (int) $this->input('requester_id') !== $this->user()?->id;
        if (! $onBehalf && ! $this->filled('requester_name')) {
            return true;
        }

        return (bool) $this->user()?->hasAnyRole(['admin', 'buyer']);
    }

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
            'items.*.quantity' => ['required', 'numeric', 'decimal:0,2', 'gt:0', 'max:9999999'],
            'items.*.unit' => ['required', Rule::enum(Unit::class)], // Spec 076.
            'items.*.estimated_unit_price' => ['nullable', 'numeric', 'decimal:0,2', 'gte:0', 'max:99999999'],
            // Spec 015: capturar a nombre de otra persona.
            'requester_id' => ['nullable', 'integer', 'prohibits:requester_name'],
            'requester_name' => ['nullable', 'string', 'max:120'],
        ];
    }

    /** @return array<string, string> */
    public function messages(): array
    {
        return [
            'items.required' => 'Agrega al menos un artículo.',
            'items.min' => 'Agrega al menos un artículo.',
            'items.*.quantity.gt' => 'La cantidad debe ser mayor a 0.',
            'items.*.quantity.decimal' => 'Usa máximo 2 decimales.',
            'items.*.unit.enum' => 'Elige una unidad de la lista.',
            'items.*.description.required' => 'Describe el artículo.',
            'needed_by.after_or_equal' => 'La fecha requerida no puede ser anterior a hoy.',
        ];
    }

    /** Spec 076: piezas, cajas y demás unidades que se cuentan solo aceptan enteros. */
    public function after(): array
    {
        return [function (Validator $v) {
            foreach ((array) $this->input('items', []) as $i => $item) {
                if (! is_array($item) || ! is_numeric($item['quantity'] ?? null) || ! is_string($item['unit'] ?? null)) {
                    continue;
                }
                $error = Unit::quantityError($item['unit'], $item['quantity'], trim((string) ($item['description'] ?? '')) ?: 'Este artículo');
                if ($error !== null) {
                    $v->errors()->add("items.$i.quantity", $error);
                }
            }
        }];
    }
}
