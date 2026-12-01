<?php

use App\Domain\Companies\Models\Company;
use App\Models\User;
use Database\Seeders\RoleSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

pest()->extend(TestCase::class)
    ->use(RefreshDatabase::class)
    ->beforeEach(fn () => $this->seed(RoleSeeder::class))
    ->in('Feature');

/** Autentica al usuario y fija la empresa activa vía header. */
function actingInCompany(User $user, Company $company): TestCase
{
    Sanctum::actingAs($user);

    return test()->withHeader('X-Company-Id', (string) $company->id);
}
