<?php

use App\Rules\MexicanPhone;
use App\Rules\PersonName;
use Illuminate\Support\Facades\Validator;

/** Spec 031 · CA-1, CA-3. */
function passes(object $rule, mixed $value): bool
{
    return Validator::make(['v' => $value], ['v' => [$rule]])->passes();
}

it('accepts a 10-digit phone', function () {
    expect(passes(new MexicanPhone, '4771234567'))->toBeTrue();
});

it('rejects phones that are not exactly 10 digits', function (string $value) {
    expect(passes(new MexicanPhone, $value))->toBeFalse();
})->with(['477 123 4567', '477-123-4567', '+524771234567', '47712345', '47712345678', '477123456a']);

it('accepts person names with accents, dots, apostrophes and hyphens', function (string $value) {
    expect(passes(new PersonName, $value))->toBeTrue();
})->with(['María José', 'Iván Soto', "D'Angelo", 'Ana-Lucía Peña', 'Dr. Núñez']);

it('rejects person names with digits or symbols', function (string $value) {
    expect(passes(new PersonName, $value))->toBeFalse();
})->with(['Marta 2', '12345', 'Ana@home', '<b>Ana</b>']);

it('limits money to two decimals', function () {
    $rules = ['p' => ['numeric', 'decimal:0,2', 'gt:0', 'max:99999999']];
    expect(Validator::make(['p' => '10.50'], $rules)->passes())->toBeTrue()
        ->and(Validator::make(['p' => '10.505'], $rules)->passes())->toBeFalse()
        ->and(Validator::make(['p' => '0'], $rules)->passes())->toBeFalse();
});
