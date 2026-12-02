<?php

namespace App\Rules;

use Closure;
use Illuminate\Contracts\Validation\ValidationRule;

/** Spec 031 · RN-1: exactly 10 digits, no area code, spaces, dashes or plus sign. */
final class MexicanPhone implements ValidationRule
{
    public const PATTERN = '/^[0-9]{10}$/';

    public function validate(string $attribute, mixed $value, Closure $fail): void
    {
        if (! is_string($value) || ! preg_match(self::PATTERN, $value)) {
            $fail('Escribe 10 dígitos, solo números.');
        }
    }
}
