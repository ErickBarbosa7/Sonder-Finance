<?php

// Spec 010 · Alta de proveedores por la empresa

use App\Domain\Companies\Models\Company;
use App\Domain\Suppliers\Models\Supplier;
use App\Domain\Suppliers\Notifications\SupplierOnboarded;
use App\Models\User;
use Illuminate\Support\Facades\Notification;

beforeEach(function () {
    Notification::fake();
    $this->company = Company::factory()->create(['name' => 'Hotel Sierra Azul']);
    $this->buyer = User::factory()->memberOf($this->company, ['buyer'])->create();
    $this->payload = [
        'name' => 'Limpieza Total', 'legal_name' => 'Limpieza Total S.A. de C.V.', 'rfc' => 'ltl150312ab1',
        'contact_name' => 'Rosa Gil', 'email' => 'rosa@limpieza.mx', 'city' => 'León', 'categories' => ['office'],
    ];
});

function onboard(array $payload, ?User $as = null): \Illuminate\Testing\TestResponse
{
    $t = test();

    return actingInCompany($as ?? $t->buyer, $t->company)->postJson('/api/v1/suppliers', $payload);
}

it('creates the supplier with an active link and emails a setup link (CA-1, RN-3)', function () {
    onboard($this->payload)->assertCreated()
        ->assertJsonPath('data.rfc', 'LTL150312AB1')
        ->assertJsonPath('data.pending_activation', true)
        ->assertJsonPath('message', 'Agregamos a Limpieza Total y le enviamos la invitación a rosa@limpieza.mx.');

    $supplier = Supplier::firstWhere('rfc', 'LTL150312AB1');
    $contact = User::firstWhere('email', 'rosa@limpieza.mx');
    expect($supplier->onboarded_by_company_id)->toBe($this->company->id)
        ->and($supplier->phone)->toBeNull()
        ->and($this->company->suppliers()->first()->getRelation('link')->status->value)->toBe('active')
        ->and($contact->email_verified_at)->toBeNull();

    Notification::assertSentTo($contact, SupplierOnboarded::class, function (SupplierOnboarded $n) use ($contact) {
        $mail = $n->toMail($contact);

        return $mail->subject === 'Hotel Sierra Azul te invitó a cotizar en Sonder'
            && str_contains($mail->actionUrl, '/restablecer?token=')
            && ! str_contains(implode(' ', $mail->introLines), 'contraseña:');
    });
});

it('does not duplicate an existing RFC (CA-2)', function () {
    Supplier::factory()->create(['rfc' => 'LTL150312AB1']);

    onboard($this->payload)->assertUnprocessable()
        ->assertJsonPath('errors.rfc.0', 'Este proveedor ya está en Sonder. Invítalo desde el directorio.');
});

it('rejects an email that already has an account (CA-3)', function () {
    User::factory()->create(['email' => 'rosa@limpieza.mx']);

    onboard($this->payload)->assertUnprocessable()->assertJsonValidationErrors('email');
    expect(Supplier::where('rfc', 'LTL150312AB1')->exists())->toBeFalse();
});

it('activates the account when the supplier sets a password from the link (CA-4)', function () {
    onboard($this->payload)->assertCreated();
    $contact = User::firstWhere('email', 'rosa@limpieza.mx');
    $token = null;
    Notification::assertSentTo($contact, SupplierOnboarded::class, function (SupplierOnboarded $n) use (&$token) {
        $token = $n->token;

        return true;
    });

    $this->postJson('/api/v1/auth/reset-password', [
        'email' => 'rosa@limpieza.mx', 'token' => $token, 'password' => 'Sonder2026!', 'password_confirmation' => 'Sonder2026!',
    ])->assertOk();

    expect($contact->fresh()->email_verified_at)->not->toBeNull()
        ->and(Supplier::firstWhere('rfc', 'LTL150312AB1')->pendingActivation())->toBeFalse();
});

it('rejects an expired or reused link (CA-5)', function () {
    onboard($this->payload)->assertCreated();

    $this->postJson('/api/v1/auth/reset-password', [
        'email' => 'rosa@limpieza.mx', 'token' => 'invalid', 'password' => 'Sonder2026!', 'password_confirmation' => 'Sonder2026!',
    ])->assertUnprocessable()->assertJsonPath('errors.email.0', 'El enlace no es válido o ya venció.');
});

it('can be invited to RFQs before activation and the invite can be resent once a minute (CA-6, RN-4)', function () {
    $id = onboard($this->payload)->json('data.id');

    actingInCompany($this->buyer, $this->company)->getJson('/api/v1/suppliers')
        ->assertJsonPath('data.0.link.status', 'active')
        ->assertJsonPath('data.0.pending_activation', true);

    actingInCompany($this->buyer, $this->company)->postJson("/api/v1/suppliers/{$id}/resend-invite")->assertOk();
    actingInCompany($this->buyer, $this->company)->postJson("/api/v1/suppliers/{$id}/resend-invite")->assertUnprocessable();
    Notification::assertSentToTimes(User::firstWhere('email', 'rosa@limpieza.mx'), SupplierOnboarded::class, 2);
});

it('forbids requesters from onboarding suppliers (CA-7)', function () {
    $requester = User::factory()->memberOf($this->company, ['requester'])->create();

    onboard($this->payload, $requester)->assertForbidden();
});

it('shows the onboarded supplier in other companies directory with public data only (CA-8)', function () {
    onboard($this->payload)->assertCreated();
    $other = Company::factory()->create();
    $otherBuyer = User::factory()->memberOf($other, ['buyer'])->create();

    actingInCompany($otherBuyer, $other)->getJson('/api/v1/supplier-directory?search=limpieza')
        ->assertJsonCount(1, 'data')->assertJsonPath('data.0.link', null)
        ->assertJsonMissingPath('data.0.email')->assertJsonMissingPath('data.0.pending_activation');
});
