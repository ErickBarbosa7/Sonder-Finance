<?php

namespace App\Http\Requests\Suppliers;

use App\Domain\Suppliers\Support\Categories;
use App\Rules\MexicanPhone;
use Illuminate\Validation\Rule;

/** Reglas compartidas entre registro y edición de perfil. */
final class SupplierProfileRules
{
    public const RFC_REGEX = '/^[A-ZÑ&]{3,4}\d{6}[A-Z\d]{3}$/i';

    /** @return array<string, mixed> */
    public static function rules(string $prefix = '', ?int $ignoreId = null): array
    {
        return [
            "{$prefix}name" => ['required', 'string', 'max:120'],
            "{$prefix}legal_name" => ['required', 'string', 'max:200'],
            "{$prefix}rfc" => ['required', 'string', 'regex:'.self::RFC_REGEX, Rule::unique('suppliers', 'rfc')->ignore($ignoreId)],
            "{$prefix}email" => ['required', 'email', 'max:160'],
            "{$prefix}phone" => ['required', 'string', new MexicanPhone],
            "{$prefix}address" => ['nullable', 'string', 'max:255'],
            "{$prefix}city" => ['nullable', 'string', 'max:80'],
            "{$prefix}categories" => ['required', 'array', 'min:1', 'max:6'],
            "{$prefix}categories.*" => Categories::itemRules(),
            "{$prefix}description" => ['nullable', 'string', 'max:1000'],
        ];
    }

    /** @return array<string, string> */
    public static function messages(string $prefix = ''): array
    {
        return [
            "{$prefix}rfc.regex" => 'El RFC no tiene un formato válido.',
            "{$prefix}rfc.unique" => 'Ya existe un proveedor registrado con este RFC.',
            "{$prefix}categories.required" => 'Elige al menos una categoría.',
            "{$prefix}categories.min" => 'Elige al menos una categoría.',
            ...Categories::messages("{$prefix}categories.*"),
        ];
    }
}
