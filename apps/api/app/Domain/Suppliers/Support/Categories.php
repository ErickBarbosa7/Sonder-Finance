<?php

namespace App\Domain\Suppliers\Support;

use App\Domain\Suppliers\Enums\SupplierCategory;

/** Spec 030: las categorías son las de la lista o un texto propio corto. */
final class Categories
{
    public const MAX_LENGTH = 40;

    /** Letras, números, espacios y . , & / - (sin etiquetas ni símbolos raros). */
    public const CUSTOM_REGEX = '/^[\p{L}\p{N} .,&\/-]+$/u';

    /**
     * Limpia espacios, convierte lo que coincide con una categoría de la lista (por valor o por nombre) a su valor
     * y quita repetidos sin distinguir mayúsculas.
     *
     * @param  mixed  $input
     * @return list<mixed>  Lo que no es texto se deja tal cual para que la validación lo rechace.
     */
    public static function normalize($input): array
    {
        if (! is_array($input)) {
            return [];
        }
        $out = [];
        $seen = [];
        foreach ($input as $item) {
            if (! is_string($item)) {
                $out[] = $item;

                continue;
            }
            $text = trim((string) preg_replace('/\s+/u', ' ', $item));
            $text = self::toKnown($text) ?? $text;
            $key = mb_strtolower($text);
            if ($text === '' || isset($seen[$key])) {
                continue;
            }
            $seen[$key] = true;
            $out[] = $text;
        }

        return $out;
    }

    /** Valor de la lista si el texto coincide con su valor o su nombre. */
    public static function toKnown(string $text): ?string
    {
        $needle = mb_strtolower($text);
        foreach (SupplierCategory::cases() as $c) {
            if ($needle === $c->value || $needle === mb_strtolower($c->label())) {
                return $c->value;
            }
        }

        return null;
    }

    /** Reglas de cada elemento: una de la lista o un texto propio válido. @return list<mixed> */
    public static function itemRules(): array
    {
        return ['string', 'min:2', 'max:'.self::MAX_LENGTH, 'regex:'.self::CUSTOM_REGEX];
    }

    /** @return array<string, string> */
    public static function messages(string $field): array
    {
        return [
            "{$field}.min" => 'La categoría debe tener al menos 2 caracteres.',
            "{$field}.max" => 'La categoría puede tener hasta '.self::MAX_LENGTH.' caracteres.',
            "{$field}.regex" => 'Usa solo letras, números y espacios en la categoría.',
        ];
    }
}
