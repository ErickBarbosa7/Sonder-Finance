<?php

namespace Database\Factories;

use App\Domain\Companies\Models\Company;
use Illuminate\Database\Eloquent\Factories\Factory;

/** @extends Factory<Company> */
class CompanyFactory extends Factory
{
    protected $model = Company::class;

    /** @return array<string, mixed> */
    public function definition(): array
    {
        return [
            'name' => fake()->company(),
            'legal_name' => fake()->company().' S.A. de C.V.',
            'rfc' => strtoupper(fake()->bothify('???######???')),
            'address' => fake()->address(),
            'phone' => fake()->numerify('55########'),
        ];
    }
}
