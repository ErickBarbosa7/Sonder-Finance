<?php

namespace Database\Factories;

use App\Domain\Suppliers\Models\Supplier;
use App\Models\User;
use Illuminate\Database\Eloquent\Factories\Factory;

/** @extends Factory<Supplier> */
class SupplierFactory extends Factory
{
    protected $model = Supplier::class;

    /** @return array<string, mixed> */
    public function definition(): array
    {
        return [
            'name' => fake()->company(),
            'legal_name' => fake()->company().' S.A. de C.V.',
            'rfc' => strtoupper(fake()->unique()->bothify('???######???')),
            'email' => fake()->companyEmail(),
            'phone' => fake()->numerify('55########'),
            'city' => fake()->city(),
            'categories' => ['construction'],
        ];
    }

    /** Crea además el usuario dueño de la cuenta de proveedor. */
    public function withUser(array $attributes = []): static
    {
        return $this->afterCreating(fn (Supplier $s) => $s->users()->attach(
            User::factory()->supplier()->create($attributes)->id,
        ));
    }
}
