<?php

// Spec 001 · CA-1, CA-2, CA-3

use App\Domain\Companies\Models\Company;
use App\Models\User;

it('logs in and returns token with companies and roles (CA-1)', function () {
    $company = Company::factory()->create(['name' => 'Constructora']);
    User::factory()->memberOf($company, ['buyer'])->create(['email' => 'ana@test.mx', 'password' => 'secret123']);

    $res = $this->postJson('/api/v1/auth/login', ['email' => 'ana@test.mx', 'password' => 'secret123', 'client' => 'business'])
        ->assertOk()
        ->assertJsonStructure(['token', 'user' => ['id', 'name', 'email', 'type', 'companies']]);

    expect($res->json('user.companies.0.name'))->toBe('Constructora')
        ->and($res->json('user.companies.0.roles'))->toBe(['buyer']);

    $this->withToken($res->json('token'))->getJson('/api/v1/auth/me')
        ->assertOk()->assertJsonPath('data.email', 'ana@test.mx');
});

it('rejects wrong credentials with generic message', function () {
    User::factory()->create(['email' => 'ana@test.mx', 'password' => 'secret123']);

    $this->postJson('/api/v1/auth/login', ['email' => 'ana@test.mx', 'password' => 'nope', 'client' => 'business'])
        ->assertUnprocessable()
        ->assertJsonPath('errors.email.0', 'Correo o contraseña incorrectos.');
});

it('throttles after 5 failed attempts (CA-2)', function () {
    $payload = ['email' => 'x@test.mx', 'password' => 'bad', 'client' => 'mobile'];
    foreach (range(1, 5) as $_) {
        $this->postJson('/api/v1/auth/login', $payload)->assertUnprocessable();
    }

    $this->postJson('/api/v1/auth/login', $payload)
        ->assertStatus(429)
        ->assertJsonPath('message', 'Demasiados intentos. Espera un minuto e inténtalo de nuevo.');
});

it('blocks supplier accounts from business and mobile (CA-3)', function (string $client) {
    User::factory()->supplier()->create(['email' => 'prov@test.mx', 'password' => 'secret123']);

    $this->postJson('/api/v1/auth/login', ['email' => 'prov@test.mx', 'password' => 'secret123', 'client' => $client])
        ->assertForbidden()
        ->assertJsonPath('message', 'Esta cuenta es de proveedor. Entra en Sonder Suppliers.');
})->with(['business', 'mobile']);

it('blocks company accounts from suppliers portal', function () {
    User::factory()->create(['email' => 'emp@test.mx', 'password' => 'secret123']);

    $this->postJson('/api/v1/auth/login', ['email' => 'emp@test.mx', 'password' => 'secret123', 'client' => 'suppliers'])
        ->assertForbidden();
});

it('logs out revoking the token', function () {
    $user = User::factory()->create(['password' => 'secret123']);
    $token = $user->createToken('t')->plainTextToken;

    $this->withToken($token)->postJson('/api/v1/auth/logout')->assertNoContent();
    expect($user->tokens()->count())->toBe(0);
});

it('lets the landing log in any account and returns its type (spec 018 · CA-8)', function () {
    $company = \App\Domain\Companies\Models\Company::factory()->create();
    $employee = User::factory()->memberOf($company, ['buyer'])->create(['email' => 'laura@test.mx']);
    $supplier = \App\Domain\Suppliers\Models\Supplier::factory()->withUser(['email' => 'prov@test.mx'])->create();

    $this->postJson('/api/v1/auth/login', ['email' => 'laura@test.mx', 'password' => 'password', 'client' => 'web'])
        ->assertOk()->assertJsonPath('user.type', 'company');
    $this->postJson('/api/v1/auth/login', ['email' => 'prov@test.mx', 'password' => 'password', 'client' => 'web'])
        ->assertOk()->assertJsonPath('user.type', 'supplier');
    expect($employee->tokens()->value('name'))->toBe('business')
        ->and($supplier->users->first()->tokens()->value('name'))->toBe('suppliers');
});

it('rejects a company account with no active company instead of opening an empty panel', function () {
    User::factory()->create(['email' => 'sola@test.mx', 'password' => 'secret123']);

    $this->postJson('/api/v1/auth/login', ['email' => 'sola@test.mx', 'password' => 'secret123', 'client' => 'web'])
        ->assertForbidden()
        ->assertJsonPath('message', 'Tu cuenta no tiene acceso a ninguna empresa. Pide a tu administrador que te invite de nuevo.');
});
