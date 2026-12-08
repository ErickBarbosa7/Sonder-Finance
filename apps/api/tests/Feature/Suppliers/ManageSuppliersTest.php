<?php

// Spec 016 · Editar y quitar proveedores

use App\Domain\Companies\Models\Company;
use App\Domain\Suppliers\Models\Supplier;
use App\Domain\Suppliers\Notifications\SupplierOnboarded;
use App\Models\User;
use App\Support\Notifications\AppNotification;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Notification;

beforeEach(function () {
    Notification::fake();
    $this->company = Company::factory()->create(['name' => 'Hotel Sierra Azul']);
    $this->buyer = User::factory()->memberOf($this->company, ['buyer'])->create();
    $this->payload = [
        'name' => 'Limpieza Total', 'legal_name' => 'Limpieza Total S.A. de C.V.', 'rfc' => 'LTL150312AB1',
        'contact_name' => 'Rosa Gil', 'email' => 'rosa@limpieza.mx', 'categories' => ['cleaning'],
    ];
    $this->onboarded = Supplier::find(actingInCompany($this->buyer, $this->company)->postJson('/api/v1/suppliers', $this->payload)->json('data.id'));
    $this->registered = Supplier::factory()->withUser(['email_verified_at' => now()])->create(['name' => 'Aceros']);
    $this->company->suppliers()->attach($this->registered->id, ['status' => 'active']);
});

function asBuyer(): \Tests\TestCase
{
    return actingInCompany(test()->buyer, test()->company);
}

it('edits a supplier we onboarded and resends the invite when the email changes (CA-1)', function () {
    asBuyer()->patchJson("/api/v1/suppliers/{$this->onboarded->id}", [...$this->payload, 'phone' => '4771112233', 'email' => 'compras@limpieza.mx'])
        ->assertOk()->assertJsonPath('data.phone', '4771112233')->assertJsonPath('data.email', 'compras@limpieza.mx');

    $contact = User::firstWhere('email', 'compras@limpieza.mx');
    expect($contact)->not->toBeNull();
    Notification::assertSentToTimes($contact, SupplierOnboarded::class, 2);
});

it('does not edit suppliers that manage their own account (CA-2)', function () {
    asBuyer()->patchJson("/api/v1/suppliers/{$this->registered->id}", [...$this->payload, 'rfc' => 'ACE150312AB1'])
        ->assertForbidden()->assertJsonPath('message', 'Estos datos los actualiza el proveedor desde su portal.');
});

it('removes a supplier keeping history and hides it from my list (CA-3, CA-5, CA-8)', function () {
    asBuyer()->deleteJson("/api/v1/suppliers/{$this->registered->id}")->assertOk();

    $link = DB::table('company_supplier')->where('supplier_id', $this->registered->id)->first();
    expect($link->status)->toBe('removed')->and($link->removed_by)->toBe($this->buyer->id)
        ->and(Supplier::find($this->registered->id))->not->toBeNull();
    asBuyer()->getJson('/api/v1/suppliers')->assertJsonMissing(['name' => 'Aceros']);
    Notification::assertSentTo($this->registered->users->first(), \App\Support\Notifications\AppNotification::class);
});

it('blocks removal while there is open work (CA-4)', function () {
    $requester = User::factory()->memberOf($this->company, ['requester'])->create();
    $pr = actingInCompany($requester, $this->company)->postJson('/api/v1/purchase-requests', [
        'title' => 'Toallas', 'priority' => 'normal', 'needed_by' => now()->addDays(5)->toDateString(),
        'items' => [['description' => 'Toalla', 'quantity' => 10, 'unit' => 'pieza']],
    ])->json('data.id');
    $admin = User::factory()->memberOf($this->company, ['admin'])->create();
    actingInCompany($admin, $this->company)->postJson("/api/v1/purchase-requests/{$pr}/approve")->assertOk();
    asBuyer()->postJson('/api/v1/rfqs', [
        'purchase_request_id' => $pr, 'due_at' => now()->addDays(2)->toDateTimeString(), 'supplier_ids' => [$this->registered->id],
    ])->assertCreated();

    asBuyer()->deleteJson("/api/v1/suppliers/{$this->registered->id}")
        ->assertStatus(409)->assertJsonPath('message', 'Tiene 1 cotización u orden en curso. Ciérralas o cancélalas antes de quitarlo.');
});

it('spec 067 · CA-1 re-inviting a removed supplier sends a normal invitation it can accept', function () {
    Notification::fake();
    asBuyer()->deleteJson("/api/v1/suppliers/{$this->registered->id}")->assertOk();
    asBuyer()->postJson("/api/v1/suppliers/{$this->registered->id}/invite")->assertCreated();

    $link = DB::table('company_supplier')->where('supplier_id', $this->registered->id)->first();
    expect($link->status)->toBe('invited')->and($link->removed_at)->toBeNull();
    Notification::assertSentTo($this->registered->users()->first(), AppNotification::class, fn (AppNotification $n) => $n->kind === 'supplier_invited');

    $this->actingAs($this->registered->users()->first());
    $invitation = collect($this->getJson('/api/v1/supplier/invitations')->json('data'))->firstWhere('status', 'invited');
    expect($invitation)->not->toBeNull();
    $this->postJson("/api/v1/supplier/invitations/{$invitation['id']}/accept")->assertSuccessful();
    expect(DB::table('company_supplier')->where('supplier_id', $this->registered->id)->value('status'))->toBe('active');
});

it('spec 067 · CA-2 a removed supplier without its own portal comes back active, as in 016 · CA-6', function () {
    $this->registered->update(['has_portal' => false]);
    asBuyer()->deleteJson("/api/v1/suppliers/{$this->registered->id}")->assertOk();
    asBuyer()->postJson("/api/v1/suppliers/{$this->registered->id}/invite")->assertCreated();

    expect(DB::table('company_supplier')->where('supplier_id', $this->registered->id)->value('status'))->toBe('active');
});

it('deletes a capture mistake that never activated and has no history (CA-7)', function () {
    $contactId = $this->onboarded->users()->first()->id;
    asBuyer()->deleteJson("/api/v1/suppliers/{$this->onboarded->id}")
        ->assertOk()->assertJsonPath('message', 'Eliminamos a Limpieza Total: nunca activó su cuenta ni tenía historial.');

    expect(Supplier::find($this->onboarded->id))->toBeNull()->and(User::find($contactId))->toBeNull();
});

it('forbids requesters (CA-8)', function () {
    $requester = User::factory()->memberOf($this->company, ['requester'])->create();
    actingInCompany($requester, $this->company)->deleteJson("/api/v1/suppliers/{$this->registered->id}")->assertForbidden();
    actingInCompany($requester, $this->company)->patchJson("/api/v1/suppliers/{$this->onboarded->id}", $this->payload)->assertForbidden();
});

it('spec 069 · CA-1 a supplier that first asked to connect sees the re-invitation and can answer it', function () {
    DB::table('company_supplier')->where('supplier_id', $this->registered->id)->update(['initiated_by' => 'supplier']);
    asBuyer()->deleteJson("/api/v1/suppliers/{$this->registered->id}")->assertOk();
    asBuyer()->postJson("/api/v1/suppliers/{$this->registered->id}/invite")->assertCreated();

    $this->actingAs($this->registered->users()->first());
    $invitation = collect($this->getJson('/api/v1/supplier/invitations')->json('data'))->firstWhere('status', 'invited');
    expect($invitation)->not->toBeNull();
    $this->postJson("/api/v1/supplier/invitations/{$invitation['id']}/reject")->assertSuccessful();
    expect(DB::table('company_supplier')->where('supplier_id', $this->registered->id)->value('status'))->toBe('rejected');
});

