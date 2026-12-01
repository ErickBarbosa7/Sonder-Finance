<?php

namespace Database\Factories;

use App\Domain\Auth\Enums\UserType;
use App\Domain\Companies\Models\Company;
use App\Models\User;
use Illuminate\Database\Eloquent\Factories\Factory;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Str;

/**
 * @extends Factory<User>
 */
class UserFactory extends Factory
{
    /**
     * The current password being used by the factory.
     */
    protected static ?string $password;

    /**
     * Define the model's default state.
     *
     * @return array<string, mixed>
     */
    public function definition(): array
    {
        return [
            'name' => fake()->name(),
            'email' => fake()->unique()->safeEmail(),
            'email_verified_at' => now(),
            'type' => UserType::Company,
            'password' => static::$password ??= Hash::make('password'),
            'remember_token' => Str::random(10),
        ];
    }

    /**
     * Indicate that the model's email address should be unverified.
     */
    public function unverified(): static
    {
        return $this->state(fn (array $attributes) => [
            'email_verified_at' => null,
        ]);
    }

    public function supplier(): static
    {
        return $this->state(fn () => ['type' => UserType::Supplier]);
    }

    /** @param  list<string>  $roles */
    public function memberOf(Company $company, array $roles = ['requester'], ?int $departmentId = null): static
    {
        return $this->afterCreating(function (User $user) use ($company, $roles, $departmentId) {
            $company->users()->attach($user->id, ['department_id' => $departmentId]);
            setPermissionsTeamId($company->id);
            $user->assignRole($roles);
            $user->unsetRelation('roles');
        });
    }
}
