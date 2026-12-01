<?php

// Spec 001 · CA-5: empresa A nunca accede a datos de empresa B

use App\Domain\Companies\Models\Company;
use App\Domain\Companies\Models\Department;
use App\Models\User;

beforeEach(function () {
    $this->a = Company::factory()->create();
    $this->b = Company::factory()->create();
    $this->adminA = User::factory()->memberOf($this->a, ['admin'])->create();
    $this->depB = Department::withoutGlobalScopes()->forceCreate(['company_id' => $this->b->id, 'name' => 'Secreto B']);
    $this->userB = User::factory()->memberOf($this->b, ['requester'])->create();
});

it('returns 403 when requesting a company the user does not belong to', function () {
    actingInCompany($this->adminA, $this->b)->getJson('/api/v1/company')->assertForbidden();
});

it('returns 404 for another company department (CA-5)', function () {
    actingInCompany($this->adminA, $this->a)->getJson("/api/v1/departments/{$this->depB->id}")->assertNotFound();
    actingInCompany($this->adminA, $this->a)->putJson("/api/v1/departments/{$this->depB->id}", ['name' => 'X'])->assertNotFound();
    actingInCompany($this->adminA, $this->a)->deleteJson("/api/v1/departments/{$this->depB->id}")->assertNotFound();
});

it('lists only own company departments and users', function () {
    Department::withoutGlobalScopes()->forceCreate(['company_id' => $this->a->id, 'name' => 'Obra A']);

    actingInCompany($this->adminA, $this->a)->getJson('/api/v1/departments')
        ->assertOk()->assertJsonCount(1, 'data')->assertJsonPath('data.0.name', 'Obra A');

    actingInCompany($this->adminA, $this->a)->getJson('/api/v1/users')
        ->assertOk()->assertJsonMissing(['email' => $this->userB->email]);
});

it('returns 404 when editing a user from another company', function () {
    actingInCompany($this->adminA, $this->a)->patchJson("/api/v1/users/{$this->userB->id}", ['roles' => ['buyer']])
        ->assertNotFound();
});

it('roles are isolated per company', function () {
    $this->b->users()->attach($this->adminA->id);
    setPermissionsTeamId($this->b->id);
    $this->adminA->assignRole('requester');

    expect($this->adminA->rolesIn($this->a))->toBe(['admin'])
        ->and($this->adminA->rolesIn($this->b))->toBe(['requester']);

    // Como solicitante en B no puede gestionar usuarios.
    actingInCompany($this->adminA, $this->b)->getJson('/api/v1/users')->assertForbidden();
});
