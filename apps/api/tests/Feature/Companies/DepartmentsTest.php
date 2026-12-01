<?php

use App\Domain\Companies\Models\Company;
use App\Models\User;

it('creates, renames and deletes departments', function () {
    $company = Company::factory()->create();
    $admin = User::factory()->memberOf($company, ['admin'])->create();

    $id = actingInCompany($admin, $company)->postJson('/api/v1/departments', ['name' => 'Compras'])
        ->assertCreated()->json('data.id');

    actingInCompany($admin, $company)->postJson('/api/v1/departments', ['name' => 'Compras'])
        ->assertUnprocessable()->assertJsonValidationErrors('name');

    actingInCompany($admin, $company)->putJson("/api/v1/departments/{$id}", ['name' => 'Abastecimiento'])
        ->assertOk()->assertJsonPath('data.name', 'Abastecimiento');

    actingInCompany($admin, $company)->deleteJson("/api/v1/departments/{$id}")->assertNoContent();
});

it('validates RFC format when updating company', function () {
    $company = Company::factory()->create();
    $admin = User::factory()->memberOf($company, ['admin'])->create();

    actingInCompany($admin, $company)->putJson('/api/v1/company', ['name' => 'X', 'rfc' => '123'])
        ->assertUnprocessable()->assertJsonPath('errors.rfc.0', 'El RFC no tiene un formato válido.');

    actingInCompany($admin, $company)->putJson('/api/v1/company', ['name' => 'Nueva', 'rfc' => 'CBA150312AB1'])
        ->assertOk()->assertJsonPath('data.name', 'Nueva');
});
