<?php

// Spec 001 · CA-4, RN-3

use App\Domain\Companies\Models\Company;
use App\Domain\Companies\Models\Department;
use App\Domain\Companies\Notifications\InvitedToCompany;
use App\Models\User;
use Illuminate\Support\Facades\Notification;

beforeEach(function () {
    $this->company = Company::factory()->create();
    $this->admin = User::factory()->memberOf($this->company, ['admin'])->create();
    $this->department = Department::withoutGlobalScopes()->forceCreate(['company_id' => $this->company->id, 'name' => 'Obra']);
});

it('invites a user with roles and department (CA-4)', function () {
    Notification::fake();

    actingInCompany($this->admin, $this->company)->postJson('/api/v1/users', [
        'name' => 'Juan Pérez',
        'email' => 'juan@test.mx',
        'department_id' => $this->department->id,
        'roles' => ['requester', 'approver'],
    ])->assertCreated()
        ->assertJsonPath('data.department.name', 'Obra')
        ->assertJsonPath('data.roles', ['approver', 'requester']);

    $juan = User::firstWhere('email', 'juan@test.mx');
    Notification::assertSentTo($juan, InvitedToCompany::class);
});

it('rejects assigning owner role', function () {
    actingInCompany($this->admin, $this->company)->postJson('/api/v1/users', [
        'name' => 'X', 'email' => 'x@test.mx', 'roles' => ['owner'],
    ])->assertUnprocessable()->assertJsonValidationErrors('roles.0');
});

it('forbids non managers from managing users (RN-3)', function () {
    $buyer = User::factory()->memberOf($this->company, ['buyer'])->create();

    actingInCompany($buyer, $this->company)->getJson('/api/v1/users')->assertForbidden();
    actingInCompany($buyer, $this->company)->postJson('/api/v1/users', [
        'name' => 'X', 'email' => 'x@test.mx', 'roles' => ['requester'],
    ])->assertForbidden();
});

it('updates roles, department and deactivates a member', function () {
    $member = User::factory()->memberOf($this->company, ['requester'])->create();

    actingInCompany($this->admin, $this->company)->patchJson("/api/v1/users/{$member->id}", [
        'roles' => ['buyer'], 'department_id' => $this->department->id, 'is_active' => false,
    ])->assertOk()
        ->assertJsonPath('data.roles', ['buyer'])
        ->assertJsonPath('data.is_active', false);
});

it('inactive member cannot access the company', function () {
    $member = User::factory()->memberOf($this->company, ['requester'])->create();
    $this->company->users()->updateExistingPivot($member->id, ['is_active' => false]);

    actingInCompany($member, $this->company)->getJson('/api/v1/company')->assertForbidden();
});
