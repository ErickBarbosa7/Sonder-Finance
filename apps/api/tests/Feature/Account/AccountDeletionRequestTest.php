<?php

// Spec 040 · CA-8

use App\Notifications\AccountDeletionRequested;
use Illuminate\Support\Facades\Notification;

it('stores an account deletion request and notifies support', function () {
    Notification::fake();
    config(['app.support_email' => 'soporte@test.mx']);

    $this->postJson('/api/v1/account-deletion-requests', [
        'name' => 'Ana López',
        'email' => 'ANA@Test.MX',
        'company' => 'Constructora del Bajío',
        'reason' => 'Ya no uso la app',
    ])->assertCreated();

    $this->assertDatabaseHas('account_deletion_requests', [
        'email' => 'ana@test.mx',
        'status' => 'pending',
    ]);

    Notification::assertSentOnDemand(AccountDeletionRequested::class);
});

it('validates required fields', function () {
    $this->postJson('/api/v1/account-deletion-requests', [])
        ->assertUnprocessable()
        ->assertJsonValidationErrors(['name', 'email']);
});

it('confirms without revealing whether the email belongs to an account', function () {
    Notification::fake();

    $this->postJson('/api/v1/account-deletion-requests', [
        'name' => 'Nadie',
        'email' => 'nadie@test.mx',
    ])->assertCreated()->assertJsonPath(
        'message',
        'Recibimos tu solicitud. Te contactaremos para confirmar la eliminación de tu cuenta.',
    );
});
