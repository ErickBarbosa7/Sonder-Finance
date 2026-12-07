<?php

// Spec 004 · CA-3, CA-4, CA-7, RN-2, RN-3, RN-4 (lado empresa)

use App\Domain\Companies\Models\Company;
use App\Domain\Suppliers\Models\Supplier;
use App\Models\User;
use App\Support\Notifications\AppNotification;
use Illuminate\Support\Facades\Notification;

beforeEach(function () {
    $this->company = Company::factory()->create();
    $this->buyer = User::factory()->memberOf($this->company, ['buyer'])->create();
    $this->aceros = Supplier::factory()->withUser()->create(['name' => 'Aceros del Centro', 'categories' => ['construction'], 'city' => 'León']);
    $this->papel = Supplier::factory()->withUser()->create(['name' => 'Papelería Lux', 'categories' => ['office']]);
});

it('searches directory by name and category hiding contact info (CA-3, RN-4)', function () {
    actingInCompany($this->buyer, $this->company)->getJson('/api/v1/supplier-directory?search=aceros')
        ->assertOk()->assertJsonCount(1, 'data')
        ->assertJsonPath('data.0.name', 'Aceros del Centro')
        ->assertJsonPath('data.0.link', null)
        ->assertJsonMissingPath('data.0.email');

    actingInCompany($this->buyer, $this->company)->getJson('/api/v1/supplier-directory?category=office')
        ->assertJsonCount(1, 'data')->assertJsonPath('data.0.name', 'Papelería Lux');
});

it('invites a registered supplier and notifies (CA-4)', function () {
    Notification::fake();

    actingInCompany($this->buyer, $this->company)->postJson("/api/v1/suppliers/{$this->aceros->id}/invite")
        ->assertCreated()->assertJsonPath('message', 'Invitación enviada a Aceros del Centro.');

    Notification::assertSentTo($this->aceros->users->first(), AppNotification::class, fn ($n) => $n->kind === 'supplier_invited' && $n->path === '/clientes?vista=invitations');
    actingInCompany($this->buyer, $this->company)->getJson('/api/v1/supplier-directory?search=aceros')
        ->assertJsonPath('data.0.link.status', 'invited');

    actingInCompany($this->buyer, $this->company)->postJson("/api/v1/suppliers/{$this->aceros->id}/invite")
        ->assertUnprocessable()->assertJsonPath('errors.supplier.0', 'Ya enviaste una invitación a este proveedor.');
});

it('shows contact data once the link is active (RN-4)', function () {
    $this->company->suppliers()->attach($this->aceros->id, ['status' => 'active']);

    actingInCompany($this->buyer, $this->company)->getJson('/api/v1/suppliers?status=active')
        ->assertOk()->assertJsonCount(1, 'data')
        ->assertJsonPath('data.0.email', $this->aceros->email)
        ->assertJsonPath('data.0.link.status', 'active');
});

it('allows re-inviting after rejection (RN-3)', function () {
    Notification::fake();
    $this->company->suppliers()->attach($this->aceros->id, ['status' => 'rejected']);

    actingInCompany($this->buyer, $this->company)->postJson("/api/v1/suppliers/{$this->aceros->id}/invite")->assertCreated();
    expect($this->company->suppliers()->first()->getRelation('link')->status->value)->toBe('invited');
});

it('only admin or buyer can invite (RN-2, CA-6 of 009)', function () {
    $requester = User::factory()->memberOf($this->company, ['requester'])->create();

    actingInCompany($requester, $this->company)->postJson("/api/v1/suppliers/{$this->aceros->id}/invite")->assertForbidden();
});

it('links are isolated per company', function () {
    $other = Company::factory()->create();
    $other->suppliers()->attach($this->aceros->id, ['status' => 'active']);

    actingInCompany($this->buyer, $this->company)->getJson('/api/v1/suppliers')->assertJsonCount(0, 'data');
    actingInCompany($this->buyer, $this->company)->getJson('/api/v1/supplier-directory?search=aceros')
        ->assertJsonPath('data.0.link', null);
});
