<?php

// Spec 004 · CA-1, CA-2, CA-6 (lado proveedor)

use App\Domain\Companies\Models\Company;
use App\Domain\Suppliers\Models\Supplier;
use App\Models\User;
use Laravel\Sanctum\Sanctum;

function registerPayload(array $overrides = []): array
{
    return array_replace_recursive([
        'user' => ['name' => 'Pedro Ruiz', 'email' => 'pedro@aceros.mx', 'password' => 'secreto123', 'password_confirmation' => 'secreto123'],
        'supplier' => [
            'name' => 'Aceros del Centro', 'legal_name' => 'Aceros del Centro S.A. de C.V.', 'rfc' => 'ACE150312AB1',
            'email' => 'ventas@aceros.mx', 'phone' => '4771112233', 'city' => 'León', 'categories' => ['construction', 'hardware'],
        ],
    ], $overrides);
}

it('registers a supplier and returns a usable token (CA-1)', function () {
    $res = $this->postJson('/api/v1/supplier/register', registerPayload())
        ->assertCreated()
        ->assertJsonPath('user.type', 'supplier')
        ->assertJsonPath('user.supplier.name', 'Aceros del Centro');

    $this->withToken($res->json('token'))->getJson('/api/v1/supplier/profile')
        ->assertOk()
        ->assertJsonPath('data.rfc', 'ACE150312AB1')
        ->assertJsonPath('data.categories.0.label', 'Materiales de construcción');

    $this->postJson('/api/v1/auth/login', ['email' => 'pedro@aceros.mx', 'password' => 'secreto123', 'client' => 'suppliers'])->assertOk();
});

it('does not leave a self-registered supplier as a pending invitation', function () {
    $res = $this->postJson('/api/v1/supplier/register', registerPayload())->assertCreated();

    expect(\App\Models\User::firstWhere('email', 'pedro@aceros.mx')->email_verified_at)->not->toBeNull();
    $this->withToken($res->json('token'))->getJson('/api/v1/supplier/team')->assertOk()->assertJsonPath('data.0.pending', false);
});

it('validates RFC format and uniqueness (CA-2)', function () {
    $this->postJson('/api/v1/supplier/register', registerPayload(['supplier' => ['rfc' => '123']]))
        ->assertUnprocessable()->assertJsonValidationErrors(['supplier.rfc' => 'El RFC no tiene un formato válido.']);

    Supplier::factory()->create(['rfc' => 'ACE150312AB1']);
    $this->postJson('/api/v1/supplier/register', registerPayload())
        ->assertUnprocessable()->assertJsonValidationErrors(['supplier.rfc' => 'Ya existe un proveedor registrado con este RFC.']);
});

it('requires at least one category', function () {
    $payload = registerPayload();
    $payload['supplier']['categories'] = [];
    $this->postJson('/api/v1/supplier/register', $payload)
        ->assertUnprocessable()->assertJsonValidationErrors('supplier.categories');
});

it('accepts and rejects invitations (CA-6)', function () {
    $supplier = Supplier::factory()->withUser()->create();
    $user = $supplier->users->first();
    [$a, $b] = Company::factory()->count(2)->create();
    $a->suppliers()->attach($supplier->id, ['status' => 'invited', 'invited_at' => now()]);
    $b->suppliers()->attach($supplier->id, ['status' => 'invited', 'invited_at' => now()]);
    Sanctum::actingAs($user);

    $invites = $this->getJson('/api/v1/supplier/invitations')->assertOk()->assertJsonCount(2, 'data')->json('data');
    $this->getJson('/api/v1/supplier/dashboard')->assertJsonPath('data.invitations_pending', 2);

    $this->postJson("/api/v1/supplier/invitations/{$invites[0]['id']}/accept")->assertOk()->assertJsonPath('data.status', 'active');
    $this->postJson("/api/v1/supplier/invitations/{$invites[1]['id']}/reject")->assertOk()->assertJsonPath('data.status', 'rejected');
    $this->postJson("/api/v1/supplier/invitations/{$invites[0]['id']}/reject")->assertStatus(409);

    $this->getJson('/api/v1/supplier/dashboard')->assertJsonPath('data.clients', 1);
});

it('cannot answer invitations of another supplier', function () {
    $mine = Supplier::factory()->withUser()->create();
    $other = Supplier::factory()->create();
    $company = Company::factory()->create();
    $company->suppliers()->attach($other->id, ['status' => 'invited', 'invited_at' => now()]);
    $linkId = $company->suppliers()->first()->getRelation('link')->id;

    Sanctum::actingAs($mine->users->first());
    $this->postJson("/api/v1/supplier/invitations/{$linkId}/accept")->assertNotFound();
});

it('blocks company users from supplier portal', function () {
    $company = Company::factory()->create();
    Sanctum::actingAs(User::factory()->memberOf($company, ['admin'])->create());

    $this->getJson('/api/v1/supplier/profile')->assertForbidden();
});

it('updates own profile', function () {
    $supplier = Supplier::factory()->withUser()->create(['rfc' => 'ACE150312AB1']);
    Sanctum::actingAs($supplier->users->first());

    $this->putJson('/api/v1/supplier/profile', [...registerPayload()['supplier'], 'name' => 'Aceros Centro'])
        ->assertOk()->assertJsonPath('data.name', 'Aceros Centro');
});

it('does not leave a self-registered company admin as pending either', function () {
    $this->postJson('/api/v1/company/register', [
        'company' => ['name' => 'Hotel Prueba'],
        'user' => ['name' => 'Luis Ríos', 'email' => 'luis@hotelprueba.mx', 'password' => 'secreto123', 'password_confirmation' => 'secreto123'],
    ])->assertCreated();

    expect(\App\Models\User::firstWhere('email', 'luis@hotelprueba.mx')->email_verified_at)->not->toBeNull();
});
