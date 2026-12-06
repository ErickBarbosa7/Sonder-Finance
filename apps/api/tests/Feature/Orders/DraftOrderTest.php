<?php

// Spec 046 · Compra directa sin proveedores registrados (borrador de orden)

use App\Domain\Companies\Models\Company;
use App\Domain\Orders\Models\PurchaseOrder;
use App\Domain\Suppliers\Models\Supplier;
use App\Models\User;
use App\Support\Notifications\AppNotification;
use Illuminate\Support\Facades\Notification;
use Laravel\Sanctum\Sanctum;

beforeEach(function () {
    Notification::fake();
    $this->company = Company::factory()->create();
    $this->employee = User::factory()->memberOf($this->company, ['requester'])->create();
    $this->admin = User::factory()->memberOf($this->company, ['admin'])->create();
    $this->buyer = User::factory()->memberOf($this->company, ['buyer'])->create();
    $this->supplier = Supplier::factory()->withUser()->create();

    $this->pr = actingInCompany($this->employee, $this->company)->postJson('/api/v1/purchase-requests', [
        'title' => 'Cemento', 'priority' => 'high', 'needed_by' => now()->addDays(7)->toDateString(),
        'items' => [['description' => 'Cemento', 'quantity' => 100, 'unit' => 'saco', 'estimated_unit_price' => 220]],
    ])->json('data');
    actingInCompany($this->admin, $this->company)->postJson("/api/v1/purchase-requests/{$this->pr['id']}/approve")->assertOk();
});

function draftPayload(array $overrides = []): array
{
    $t = test();

    return array_merge([
        'purchase_request_id' => $t->pr['id'], 'tax_rate' => 16, 'payment_terms' => 'Contado',
        'items' => [['purchase_request_item_id' => $t->pr['items'][0]['id'], 'unit_price' => 200]],
    ], $overrides);
}

function linkSupplier(): void
{
    test()->company->suppliers()->attach([test()->supplier->id => ['status' => 'active']]);
}

it('saves a draft without supplier, folio or request change (CA-4)', function () {
    $res = actingInCompany($this->buyer, $this->company)->postJson('/api/v1/purchase-orders/draft', draftPayload())->assertCreated();

    $res->assertJsonPath('data.status', 'draft')->assertJsonPath('data.folio', null)->assertJsonPath('data.supplier', null)
        ->assertJsonPath('data.total', '23200.00');
    Notification::assertNotSentTo($this->supplier->users->first(), App\Support\Notifications\AppNotification::class);
    actingInCompany($this->buyer, $this->company)->getJson("/api/v1/purchase-requests/{$this->pr['id']}")->assertJsonPath('data.status', 'approved');
});

it('edits a draft and chooses a supplier (CA-5)', function () {
    linkSupplier();
    $id = actingInCompany($this->buyer, $this->company)->postJson('/api/v1/purchase-orders/draft', draftPayload())->json('data.id');

    actingInCompany($this->buyer, $this->company)->patchJson("/api/v1/purchase-orders/{$id}", draftPayload([
        'supplier_id' => $this->supplier->id, 'tax_rate' => 8, 'items' => [['purchase_request_item_id' => $this->pr['items'][0]['id'], 'unit_price' => 100]],
    ]))->assertOk()->assertJsonPath('data.supplier.id', $this->supplier->id)->assertJsonPath('data.total', '10800.00');
    expect(PurchaseOrder::find($id)->items()->count())->toBe(1);
});

it('issues a draft: folio, issued, request ordered and supplier notified (CA-6)', function () {
    linkSupplier();
    $id = actingInCompany($this->buyer, $this->company)->postJson('/api/v1/purchase-orders/draft', draftPayload())->json('data.id');

    $res = actingInCompany($this->buyer, $this->company)->postJson("/api/v1/purchase-orders/{$id}/issue", ['supplier_id' => $this->supplier->id])->assertOk();

    expect($res->json('data.folio'))->toMatch('/^OC-\d+$/')->and($res->json('data.status'))->toBe('issued');
    actingInCompany($this->buyer, $this->company)->getJson("/api/v1/purchase-requests/{$this->pr['id']}")->assertJsonPath('data.status', 'ordered');
    Notification::assertSentTo($this->supplier->users->first(), AppNotification::class);
});

it('refuses to issue without a supplier (CA-7)', function () {
    $id = actingInCompany($this->buyer, $this->company)->postJson('/api/v1/purchase-orders/draft', draftPayload())->json('data.id');

    actingInCompany($this->buyer, $this->company)->postJson("/api/v1/purchase-orders/{$id}/issue")
        ->assertUnprocessable()->assertJsonPath('errors.supplier_id.0', 'Elige un proveedor para emitir la orden.');
    expect(PurchaseOrder::find($id)->status->value)->toBe('draft');
});

it('refuses a supplier that is not active in the company (RN-4)', function () {
    $id = actingInCompany($this->buyer, $this->company)->postJson('/api/v1/purchase-orders/draft', draftPayload())->json('data.id');

    actingInCompany($this->buyer, $this->company)->postJson("/api/v1/purchase-orders/{$id}/issue", ['supplier_id' => $this->supplier->id])->assertUnprocessable();
});

it('deletes only drafts and frees the request (CA-8)', function () {
    linkSupplier();
    $id = actingInCompany($this->buyer, $this->company)->postJson('/api/v1/purchase-orders/draft', draftPayload())->json('data.id');
    actingInCompany($this->buyer, $this->company)->deleteJson("/api/v1/purchase-orders/{$id}")->assertNoContent();
    expect(PurchaseOrder::find($id))->toBeNull();

    $again = actingInCompany($this->buyer, $this->company)->postJson('/api/v1/purchase-orders/draft', draftPayload())->assertCreated()->json('data.id');
    actingInCompany($this->buyer, $this->company)->postJson("/api/v1/purchase-orders/{$again}/issue", ['supplier_id' => $this->supplier->id])->assertOk();
    actingInCompany($this->buyer, $this->company)->deleteJson("/api/v1/purchase-orders/{$again}")->assertStatus(409);
    actingInCompany($this->buyer, $this->company)->patchJson("/api/v1/purchase-orders/{$again}", draftPayload())->assertStatus(409);
});

it('allows a single order or draft per request (CA-9)', function () {
    actingInCompany($this->buyer, $this->company)->postJson('/api/v1/purchase-orders/draft', draftPayload())->assertCreated();
    actingInCompany($this->buyer, $this->company)->postJson('/api/v1/purchase-orders/draft', draftPayload())
        ->assertStatus(409)->assertJsonPath('message', 'Esta solicitud ya tiene orden de compra.');
    linkSupplier();
    actingInCompany($this->buyer, $this->company)->postJson('/api/v1/purchase-orders', draftPayload(['supplier_id' => $this->supplier->id]))->assertStatus(409);
});

it('hides drafts from the supplier and blocks pdf and receipts (CA-10)', function () {
    linkSupplier();
    $id = actingInCompany($this->buyer, $this->company)->postJson('/api/v1/purchase-orders/draft', draftPayload(['supplier_id' => $this->supplier->id]))->json('data.id');

    actingInCompany($this->buyer, $this->company)->getJson("/api/v1/purchase-orders/{$id}/pdf")->assertStatus(409);
    actingInCompany($this->buyer, $this->company)->postJson("/api/v1/purchase-orders/{$id}/receipts", ['items' => [['purchase_order_item_id' => 1, 'quantity' => 1]]])->assertStatus(409);

    Sanctum::actingAs($this->supplier->users->first());
    $this->getJson('/api/v1/supplier/purchase-orders')->assertOk()->assertJsonCount(0, 'data');
    $this->getJson("/api/v1/supplier/purchase-orders/{$id}")->assertNotFound();
});

it('forbids requesters from drafts (CA-11)', function () {
    actingInCompany($this->employee, $this->company)->postJson('/api/v1/purchase-orders/draft', draftPayload())->assertForbidden();
});

it('keeps drafts from other companies out of reach', function () {
    $id = actingInCompany($this->buyer, $this->company)->postJson('/api/v1/purchase-orders/draft', draftPayload())->json('data.id');
    $other = Company::factory()->create();
    $stranger = User::factory()->memberOf($other, ['buyer'])->create();

    actingInCompany($stranger, $other)->deleteJson("/api/v1/purchase-orders/{$id}")->assertNotFound();
});

it('does not open a quotation request for a request that has a draft (RN-8)', function () {
    linkSupplier();
    actingInCompany($this->buyer, $this->company)->postJson('/api/v1/purchase-orders/draft', draftPayload())->assertCreated();

    actingInCompany($this->buyer, $this->company)->postJson('/api/v1/rfqs', [
        'purchase_request_id' => $this->pr['id'], 'due_at' => now()->addDays(3)->toIso8601String(), 'supplier_ids' => [$this->supplier->id],
    ])->assertStatus(409);
});
