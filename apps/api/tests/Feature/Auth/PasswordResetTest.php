<?php

// Spec 001 · CA-6

use App\Domain\Companies\Models\Company;
use App\Models\User;
use Illuminate\Auth\Notifications\ResetPassword;
use Illuminate\Support\Facades\Notification;
use Illuminate\Support\Facades\Password;

it('sends reset link and resets password (CA-6)', function () {
    Notification::fake();
    $user = User::factory()->memberOf(Company::factory()->create())->create(['email' => 'ana@test.mx']);

    $this->postJson('/api/v1/auth/forgot-password', ['email' => 'ana@test.mx'])->assertOk();
    Notification::assertSentTo($user, ResetPassword::class);

    $token = Password::broker()->createToken($user);
    $this->postJson('/api/v1/auth/reset-password', [
        'token' => $token, 'email' => 'ana@test.mx',
        'password' => 'nueva1234', 'password_confirmation' => 'nueva1234',
    ])->assertOk();

    $this->postJson('/api/v1/auth/login', ['email' => 'ana@test.mx', 'password' => 'nueva1234', 'client' => 'mobile'])->assertOk();
});

it('does not reveal whether an email exists', function () {
    $this->postJson('/api/v1/auth/forgot-password', ['email' => 'nadie@test.mx'])
        ->assertOk()
        ->assertJsonPath('message', 'Si el correo existe, te enviamos un enlace para restablecer tu contraseña.');
});

it('rejects invalid reset token', function () {
    User::factory()->create(['email' => 'ana@test.mx']);

    $this->postJson('/api/v1/auth/reset-password', [
        'token' => 'invalid', 'email' => 'ana@test.mx',
        'password' => 'nueva1234', 'password_confirmation' => 'nueva1234',
    ])->assertUnprocessable();
});
