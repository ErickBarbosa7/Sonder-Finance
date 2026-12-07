<?php

// Spec 047 · Acceso de usuarios sin depender del correo

use App\Domain\Companies\Models\Company;
use App\Domain\Companies\Notifications\InvitedToCompany;
use App\Models\User;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Notification;
use Illuminate\Support\Facades\RateLimiter;

beforeEach(function () {
    $this->company = Company::factory()->create();
    $this->admin = User::factory()->memberOf($this->company, ['admin'])->create();
    $this->pending = User::factory()->memberOf($this->company, ['buyer'])->create(['email_verified_at' => null]);
});

it('marks people who have not activated as pending (CA-1)', function () {
    actingInCompany($this->admin, $this->company)->getJson('/api/v1/users')->assertOk()
        ->assertJsonFragment(['id' => $this->pending->id, 'pending' => true])
        ->assertJsonFragment(['id' => $this->admin->id, 'pending' => false]);
});

it('assigns a generated temporary password once (CA-2, CA-4, CA-10)', function () {
    $res = actingInCompany($this->admin, $this->company)->postJson("/api/v1/users/{$this->pending->id}/password")->assertOk();

    $plain = $res->json('password');
    expect($plain)->toBeString()->toMatch('/\d/')->toMatch('/[A-Za-z]/');
    $this->pending->refresh();
    expect(Hash::check($plain, $this->pending->password))->toBeTrue()
        ->and($this->pending->email_verified_at)->not->toBeNull()
        ->and($this->pending->must_change_password)->toBeTrue()
        ->and($this->pending->password_assigned_by)->toBe($this->admin->id)
        ->and($this->pending->password_assigned_at)->not->toBeNull();
    $res->assertJsonPath('data.pending', false);
});

it('accepts a password typed by the admin and does not echo it (CA-2)', function () {
    actingInCompany($this->admin, $this->company)->postJson("/api/v1/users/{$this->pending->id}/password", ['password' => 'Clave2026x'])
        ->assertOk()->assertJsonPath('password', null);
    expect(Hash::check('Clave2026x', $this->pending->refresh()->password))->toBeTrue();
});

it('rejects a weak typed password (CA-2)', function () {
    actingInCompany($this->admin, $this->company)->postJson("/api/v1/users/{$this->pending->id}/password", ['password' => 'abc'])
        ->assertUnprocessable()->assertJsonValidationErrors('password');
});

it('closes previous sessions when assigning a password (CA-5)', function () {
    $this->pending->createToken('web');
    actingInCompany($this->admin, $this->company)->postJson("/api/v1/users/{$this->pending->id}/password")->assertOk();
    expect($this->pending->tokens()->count())->toBe(0);
});

it('resets the password of an active member but still refuses to resend the invite (spec 053 · CA-13)', function () {
    $active = User::factory()->memberOf($this->company, ['buyer'])->create();
    actingInCompany($this->admin, $this->company)->postJson("/api/v1/users/{$active->id}/password")->assertOk()->assertJsonStructure(['password']);
    expect($active->refresh()->must_change_password)->toBeTrue();
    actingInCompany($this->admin, $this->company)->postJson("/api/v1/users/{$active->id}/resend")->assertStatus(409);
});

it('does not let an admin reset their own password (spec 053 · RN-8)', function () {
    actingInCompany($this->admin, $this->company)->postJson("/api/v1/users/{$this->admin->id}/password")->assertForbidden();
});

it('forces the person to change a temporary password (CA-3)', function () {
    $plain = actingInCompany($this->admin, $this->company)->postJson("/api/v1/users/{$this->pending->id}/password")->json('password');

    $login = $this->postJson('/api/v1/auth/login', ['email' => $this->pending->email, 'password' => $plain, 'client' => 'web'])->assertOk();
    expect($login->json('user.must_change_password'))->toBeTrue();
    app('auth')->forgetGuards(); // the admin request above cached its user in the guard

    $this->withToken($login->json('token'))->postJson('/api/v1/auth/change-password', [
        'current_password' => $plain, 'password' => 'NuevaClave9', 'password_confirmation' => 'NuevaClave9',
    ])->assertOk()->assertJsonPath('user.must_change_password', false);
    expect(Hash::check('NuevaClave9', $this->pending->refresh()->password))->toBeTrue();
});

it('rejects a wrong current password or the same one (CA-3)', function () {
    $plain = actingInCompany($this->admin, $this->company)->postJson("/api/v1/users/{$this->pending->id}/password")->json('password');
    $token = $this->postJson('/api/v1/auth/login', ['email' => $this->pending->email, 'password' => $plain, 'client' => 'web'])->json('token');
    app('auth')->forgetGuards();

    $this->withToken($token)->postJson('/api/v1/auth/change-password', ['current_password' => 'mal', 'password' => 'NuevaClave9', 'password_confirmation' => 'NuevaClave9'])
        ->assertUnprocessable()->assertJsonValidationErrors('current_password');
    $this->withToken($token)->postJson('/api/v1/auth/change-password', ['current_password' => $plain, 'password' => $plain, 'password_confirmation' => $plain])
        ->assertUnprocessable()->assertJsonValidationErrors('password');
});

it('resends the invitation with a cooldown (CA-7)', function () {
    Notification::fake();
    RateLimiter::clear("company-member-resend:{$this->pending->id}");

    actingInCompany($this->admin, $this->company)->postJson("/api/v1/users/{$this->pending->id}/resend")
        ->assertOk()->assertJsonPath('message', "Reenviamos la invitación a {$this->pending->email}.");
    Notification::assertSentTo($this->pending, InvitedToCompany::class);

    actingInCompany($this->admin, $this->company)->postJson("/api/v1/users/{$this->pending->id}/resend")->assertStatus(429);
});

it('corrects the email of a pending person (CA-8)', function () {
    actingInCompany($this->admin, $this->company)->patchJson("/api/v1/users/{$this->pending->id}/email", ['email' => 'Nuevo@Test.mx'])
        ->assertOk()->assertJsonPath('data.email', 'nuevo@test.mx');

    $other = User::factory()->create();
    actingInCompany($this->admin, $this->company)->patchJson("/api/v1/users/{$this->pending->id}/email", ['email' => $other->email])
        ->assertUnprocessable()->assertJsonPath('errors.email.0', 'Este correo ya tiene una cuenta en Sonder.');
});

it('limits these actions to admins and to the own company (CA-9)', function () {
    $buyer = User::factory()->memberOf($this->company, ['buyer'])->create();
    actingInCompany($buyer, $this->company)->postJson("/api/v1/users/{$this->pending->id}/password")->assertForbidden();
    actingInCompany($buyer, $this->company)->postJson("/api/v1/users/{$this->pending->id}/resend")->assertForbidden();
    actingInCompany($buyer, $this->company)->patchJson("/api/v1/users/{$this->pending->id}/email", ['email' => 'a@b.mx'])->assertForbidden();

    $otherCompany = Company::factory()->create();
    $otherAdmin = User::factory()->memberOf($otherCompany, ['admin'])->create();
    actingInCompany($otherAdmin, $otherCompany)->postJson("/api/v1/users/{$this->pending->id}/password")->assertNotFound();
});

it('blocks company data while the password is temporary (RN-3)', function () {
    $plain = actingInCompany($this->admin, $this->company)->postJson("/api/v1/users/{$this->pending->id}/password")->json('password');
    app('auth')->forgetGuards();
    $token = $this->postJson('/api/v1/auth/login', ['email' => $this->pending->email, 'password' => $plain, 'client' => 'web'])->json('token');

    $this->withToken($token)->getJson('/api/v1/dashboard')->assertForbidden()->assertJsonPath('message', 'Crea tu contraseña para continuar.');
    $this->withToken($token)->getJson('/api/v1/auth/me')->assertOk();
});

it('opens a mobile session with a temporary password and lets the user create their own (spec 054 · CA-1, CA-3, CA-6)', function () {
    $plain = actingInCompany($this->admin, $this->company)->postJson("/api/v1/users/{$this->pending->id}/password")->json('password');
    app('auth')->forgetGuards();

    $login = $this->postJson('/api/v1/auth/login', ['email' => $this->pending->email, 'password' => $plain, 'client' => 'mobile'])
        ->assertOk()->assertJsonPath('user.must_change_password', true);
    $token = $login->json('token');
    app('auth')->forgetGuards();

    $this->withToken($token)->getJson('/api/v1/dashboard')->assertForbidden()->assertJsonPath('message', 'Crea tu contraseña para continuar.');
    $this->withToken($token)->postJson('/api/v1/auth/change-password', [
        'current_password' => $plain, 'password' => 'NuevaClave123', 'password_confirmation' => 'NuevaClave123',
    ])->assertOk()->assertJsonPath('user.must_change_password', false);
});
