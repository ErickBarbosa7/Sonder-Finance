<?php

// Spec 028 · La empresa responde solicitudes y el aislamiento entre ambos lados

use App\Domain\Companies\Models\Company;
use App\Domain\Suppliers\Models\CompanySupplier;
use App\Domain\Suppliers\Models\Supplier;
use App\Models\User;
use App\Support\Notifications\AppNotification;
use Illuminate\Support\Facades\Notification;
use Laravel\Sanctum\Sanctum;

beforeEach(function () {
    Notification::fake();
    $this->hotel = Company::factory()->create(['name' => 'Hotel Bajío', 'directory_visible' => true, 'directory_description' => 'Blancos', 'directory_categories' => ['cleaning']]);
    $this->admin = User::factory()->memberOf($this->hotel, ['admin'])->create();
    $this->buyer = User::factory()->memberOf($this->hotel, ['buyer'])->create();
    $this->requester = User::factory()->memberOf($this->hotel, ['requester'])->create();
    $this->supplier = Supplier::factory()->withUser(['email_verified_at' => now()])->create(['name' => 'Blancos del Centro', 'categories' => ['cleaning']]);
    Sanctum::actingAs($this->supplier->users->first());
    $this->postJson("/api/v1/supplier/companies/{$this->hotel->id}/request", ['message' => 'Hola, somos proveedores de blancos.'])->assertCreated();
    $this->link = CompanySupplier::where('supplier_id', $this->supplier->id)->sole();
});

it('shows the company its pending requests with the supplier basic profile (CA-4)', function () {
    actingInCompany($this->buyer, $this->hotel)->getJson('/api/v1/supplier-requests')->assertOk()->assertJsonCount(1, 'data')
        ->assertJsonPath('data.0.supplier.name', 'Blancos del Centro')->assertJsonPath('data.0.message', 'Hola, somos proveedores de blancos.')
        ->assertJsonPath('data.0.supplier.categories.0.label', 'Limpieza');
});

it('lets an admin accept: the link becomes active and the supplier is told (CA-5)', function () {
    actingInCompany($this->admin, $this->hotel)->postJson("/api/v1/supplier-requests/{$this->link->id}/accept")->assertOk()->assertJsonPath('data.status', 'active');

    expect($this->link->fresh()->status->value)->toBe('active');
    Notification::assertSentTo($this->supplier->users->first(), AppNotification::class, fn ($n) => $n->kind === 'connection_accepted');
    actingInCompany($this->buyer, $this->hotel)->getJson('/api/v1/suppliers')->assertJsonCount(1, 'data')->assertJsonPath('data.0.name', 'Blancos del Centro');
    actingInCompany($this->buyer, $this->hotel)->getJson('/api/v1/supplier-requests')->assertJsonCount(0, 'data');
});

it('lets a buyer accept or reject too (decision)', function () {
    actingInCompany($this->buyer, $this->hotel)->postJson("/api/v1/supplier-requests/{$this->link->id}/reject")->assertOk();
    expect($this->link->fresh()->status->value)->toBe('rejected');
});

it('forbids requesters from answering (RN-1)', function () {
    actingInCompany($this->requester, $this->hotel)->postJson("/api/v1/supplier-requests/{$this->link->id}/accept")->assertForbidden();
});

it('shows the supplier "No aceptada" without a reason and blocks a new request for 30 days (CA-6)', function () {
    actingInCompany($this->admin, $this->hotel)->postJson("/api/v1/supplier-requests/{$this->link->id}/reject")->assertOk();
    Notification::assertSentTo($this->supplier->users->first(), AppNotification::class, fn ($n) => $n->kind === 'connection_rejected');

    Sanctum::actingAs($this->supplier->users->first());
    $this->getJson('/api/v1/supplier/requests')->assertJsonPath('data.0.status', 'rejected');
    $this->postJson("/api/v1/supplier/companies/{$this->hotel->id}/request", [])->assertUnprocessable();
});

it('cannot answer an already answered request (CA-5)', function () {
    actingInCompany($this->admin, $this->hotel)->postJson("/api/v1/supplier-requests/{$this->link->id}/accept")->assertOk();
    actingInCompany($this->admin, $this->hotel)->postJson("/api/v1/supplier-requests/{$this->link->id}/reject")->assertStatus(409);
});

it('lets the supplier withdraw a pending request before it is answered (RN-2)', function () {
    Sanctum::actingAs($this->supplier->users->first());
    $this->deleteJson("/api/v1/supplier/requests/{$this->link->id}")->assertOk();
    expect(CompanySupplier::count())->toBe(0);
    $this->postJson("/api/v1/supplier/companies/{$this->hotel->id}/request", [])->assertCreated();
});

it('keeps requests out of the supplier invitations and company supplier list (T5)', function () {
    Sanctum::actingAs($this->supplier->users->first());
    $this->getJson('/api/v1/supplier/invitations')->assertJsonCount(0, 'data');
    $this->getJson('/api/v1/supplier/dashboard')->assertJsonPath('data.invitations_pending', 0);
    actingInCompany($this->buyer, $this->hotel)->getJson('/api/v1/suppliers')->assertJsonCount(0, 'data');
});

it('does not let the company invite or remove a supplier that is only requesting (T5)', function () {
    actingInCompany($this->buyer, $this->hotel)->postJson("/api/v1/suppliers/{$this->supplier->id}/invite")->assertUnprocessable();
    actingInCompany($this->buyer, $this->hotel)->deleteJson("/api/v1/suppliers/{$this->supplier->id}")->assertNotFound();
    expect(Supplier::find($this->supplier->id))->not->toBeNull();
});

it('does not allow a requested supplier to be invited to a quotation request (T5, CA-8)', function () {
    $pr = actingInCompany($this->buyer, $this->hotel)->postJson('/api/v1/purchase-requests', [
        'title' => 'Toallas', 'priority' => 'normal', 'needed_by' => now()->addDays(9)->toDateString(),
        'items' => [['description' => 'Toalla', 'quantity' => 10, 'unit' => 'pieza', 'estimated_unit_price' => 100]],
    ])->json('data');
    actingInCompany($this->admin, $this->hotel)->postJson("/api/v1/purchase-requests/{$pr['id']}/approve")->assertOk();

    actingInCompany($this->buyer, $this->hotel)->postJson('/api/v1/rfqs', [
        'purchase_request_id' => $pr['id'], 'due_at' => now()->addDays(2)->toDateTimeString(), 'supplier_ids' => [$this->supplier->id],
    ])->assertUnprocessable();
});

it('never shows one company the requests of another (CA-8)', function () {
    $other = Company::factory()->create(['directory_visible' => true]);
    $otherBuyer = User::factory()->memberOf($other, ['buyer'])->create();
    actingInCompany($otherBuyer, $other)->getJson('/api/v1/supplier-requests')->assertJsonCount(0, 'data');
    actingInCompany($otherBuyer, $other)->postJson("/api/v1/supplier-requests/{$this->link->id}/accept")->assertNotFound();
});
