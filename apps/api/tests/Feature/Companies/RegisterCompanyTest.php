<?php

// Spec 019 · Registro de empresa y primeros pasos

use App\Models\User;
use Spatie\Permission\Models\Role;

function registerCompany(array $overrides = []): \Illuminate\Testing\TestResponse
{
    return test()->postJson('/api/v1/company/register', array_replace_recursive([
        'company' => ['name' => 'Cafetería La Esquina', 'rfc' => 'cle200101ab1'],
        'user' => ['name' => 'Mariana Gil', 'email' => 'Mariana@LaEsquina.mx', 'password' => 'Sonder2026!', 'password_confirmation' => 'Sonder2026!'],
    ], $overrides));
}

it('has roles after migrating, without seeders (CA-4)', function () {
    expect(Role::whereIn('name', ['admin', 'buyer', 'requester'])->count())->toBe(3);
});

it('creates company, General department and an admin+buyer user, and returns a session (CA-1, CA-2)', function () {
    $res = registerCompany()->assertCreated()->assertJsonStructure(['token', 'user' => ['companies']]);
    $company = $res->json('user.companies.0');
    expect($company['name'])->toBe('Cafetería La Esquina')
        ->and($company['roles'])->toEqualCanonicalizing(['admin', 'buyer']);

    $user = User::firstWhere('email', 'mariana@laesquina.mx');
    expect($user->type->value)->toBe('company');

    $this->withToken($res->json('token'))->withHeader('X-Company-Id', (string) $company['id'])
        ->getJson('/api/v1/departments')->assertOk()->assertJsonPath('data.0.name', 'General');
});

it('rejects duplicate emails and invalid RFCs (CA-3)', function () {
    registerCompany()->assertCreated();
    expect(registerCompany()->assertUnprocessable()->json('errors')['user.email'][0])->toBe('Ya existe una cuenta con este correo. Inicia sesión.');
    registerCompany(['company' => ['rfc' => 'XX'], 'user' => ['email' => 'otro@x.mx']])->assertUnprocessable()->assertJsonValidationErrors('company.rfc');
});

it('shows first steps to the new admin and marks them as they get done (CA-5)', function () {
    $res = registerCompany()->assertCreated();
    $companyId = (string) $res->json('user.companies.0.id');
    $api = fn () => $this->withToken($res->json('token'))->withHeader('X-Company-Id', $companyId);

    $api()->getJson('/api/v1/dashboard')->assertJsonPath('data.setup', [
        'departments' => false, 'team' => false, 'suppliers' => false, 'first_request' => false,
    ]);
    $api()->postJson('/api/v1/departments', ['name' => 'Cocina'])->assertCreated();
    $api()->getJson('/api/v1/dashboard')->assertJsonPath('data.setup.departments', true);
});
