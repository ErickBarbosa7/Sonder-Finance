<?php

namespace App\Rules;

use Closure;
use Illuminate\Contracts\Validation\ValidationRule;

/** Spec 031 · RN-2: letters (accents and ñ included), spaces, dot, apostrophe and hyphen. No digits. */
final class PersonName implements ValidationRule
{
    public const PATTERN = "/^[\\p{L}][\\p{L}\\p{M}\\s.'’-]*$/u";

    public function validate(string $attribute, mixed $value, Closure $fail): void
    {
        if (! is_string($value) || ! preg_match(self::PATTERN, $value)) {
            $fail('Solo letras y espacios.');
        }
    }
}
