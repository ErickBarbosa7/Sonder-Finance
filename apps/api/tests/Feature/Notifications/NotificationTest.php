<?php

// Spec 007 · Notificaciones

use App\Domain\Companies\Models\Company;
use App\Domain\Companies\Models\Department;
use App\Domain\Suppliers\Models\Supplier;
use App\Models\User;
use Laravel\Sanctum\Sanctum;

beforeEach(function () {
    $this->company = Company::factory()->create(['name' => 'Constructora']);
    $obra = Department::withoutGlobalScopes()->forceCreate(['company_id' => $this->company->id, 'name' => 'Obra']);
    $admon = Department::withoutGlobalScopes()->forceCreate(['company_id' => $this->company->id, 'name' => 'Administración']);

    $this->employee = User::factory()->memberOf($this->company, ['requester'], $obra->id)->create();
    $this->approver = User::factory()->memberOf($this->company, ['admin'], $obra->id)->create();
    $this->otherApprover = User::factory()->memberOf($this->company, ['admin'], $admon->id)->create();
    $this->admin = User::factory()->memberOf($this->company, ['admin'], $admon->id)->create();
    $this->buyer = User::factory()->memberOf($this->company, ['buyer'], $admon->id)->create();

    $this->supplier = Supplier::factory()->withUser()->create(['name' => 'Aceros']);
    $this->supplierUser = $this->supplier->users->first();
});

function kinds(User $user): array
{
    return $user->notifications()->orderBy('created_at')->orderBy('id')->pluck('type')->all();
}

function submitRequest(): array
{
    $t = test();

    return actingInCompany($t->employee, $t->company)->postJson('/api/v1/purchase-requests', [
        'title' => 'Cemento', 'priority' => 'high', 'needed_by' => now()->addDays(7)->toDateString(),
        'items' => [['description' => 'Cemento', 'quantity' => 10, 'unit' => 'saco', 'estimated_unit_price' => 220]],
    ])->assertCreated()->json('data');
}

it('notifies every admin on submit, never the requester (CA-1, RN-2 of 009)', function () {
    submitRequest();

    expect(kinds($this->approver))->toBe(['request_submitted'])
        ->and(kinds($this->admin))->toBe(['request_submitted'])
        ->and(kinds($this->otherApprover))->toBe(['request_submitted'])
        ->and(kinds($this->employee))->toBe([])
        ->and(kinds($this->buyer))->toBe([]);
});

it('notifies every event of the table to its recipients (CA-1)', function () {
    $pr = submitRequest();
    actingInCompany($this->approver, $this->company)->postJson("/api/v1/purchase-requests/{$pr['id']}/approve")->assertOk();

    actingInCompany($this->buyer, $this->company)->postJson("/api/v1/suppliers/{$this->supplier->id}/invite")->assertSuccessful();
    Sanctum::actingAs($this->supplierUser);
    $link = $this->getJson('/api/v1/supplier/invitations')->json('data.0.id');
    $this->postJson("/api/v1/supplier/invitations/{$link}/accept")->assertSuccessful();

    $rfq = actingInCompany($this->buyer, $this->company)->postJson('/api/v1/rfqs', [
        'purchase_request_id' => $pr['id'], 'due_at' => now()->addDays(3)->toIso8601String(), 'supplier_ids' => [$this->supplier->id],
    ])->assertCreated()->json('data.id');
    Sanctum::actingAs($this->supplierUser);
    $q = $this->postJson("/api/v1/supplier/rfqs/{$rfq}/quotation", [
        'tax_rate' => 16, 'delivery_days' => 2, 'payment_terms' => 'Contado', 'valid_until' => now()->addDays(5)->toDateString(),
        'items' => [['purchase_request_item_id' => $pr['items'][0]['id'], 'unit_price' => 200]],
    ])->assertCreated()->json('data.id');
    actingInCompany($this->buyer, $this->company)->postJson("/api/v1/rfqs/{$rfq}/award", ['quotation_id' => $q])->assertOk();
    $order = actingInCompany($this->buyer, $this->company)->postJson('/api/v1/purchase-orders', ['quotation_id' => $q])->assertCreated()->json('data');

    Sanctum::actingAs($this->supplierUser);
    foreach (['accepted', 'in_progress', 'delivered'] as $s) {
        $this->postJson("/api/v1/supplier/purchase-orders/{$order['id']}/status", ['status' => $s])->assertOk();
    }
    actingInCompany($this->buyer, $this->company)->postJson("/api/v1/purchase-orders/{$order['id']}/receipts", [
        'items' => [['purchase_order_item_id' => $order['items'][0]['id'], 'quantity' => 10]],
    ])->assertOk();

    // Mismo segundo en la prueba: se compara el conjunto, no el orden.
    expect(kinds($this->employee))->toEqualCanonicalizing(['request_approved', 'order_completed'])
        ->and(kinds($this->supplierUser))->toEqualCanonicalizing(['supplier_invited', 'rfq_received', 'quotation_selected', 'order_issued'])
        ->and(kinds($this->buyer))->toEqualCanonicalizing(['quotation_received', 'order_accepted', 'order_delivered']);
});

it('notifies requester on rejection with the reason', function () {
    $pr = submitRequest();
    actingInCompany($this->approver, $this->company)->postJson("/api/v1/purchase-requests/{$pr['id']}/reject", ['comment' => 'Hay en almacén'])->assertOk();

    actingInCompany($this->employee, $this->company)->getJson('/api/v1/notifications')
        ->assertJsonPath('data.0.kind', 'request_rejected')
        ->assertJsonPath('data.0.path', "/solicitudes/{$pr['id']}")
        ->assertJsonPath('data.0.body', 'Cemento “Hay en almacén”');
});

it('lists unread first with counter and marks one as read (CA-2)', function () {
    submitRequest();
    submitRequest();
    $first = $this->approver->notifications()->oldest()->first();

    actingInCompany($this->approver, $this->company)->postJson("/api/v1/notifications/{$first->id}/read")
        ->assertOk()->assertJsonPath('meta.unread', 1);

    actingInCompany($this->approver, $this->company)->getJson('/api/v1/notifications')
        ->assertOk()
        ->assertJsonPath('meta.unread', 1)
        ->assertJsonPath('data.0.read', false)
        ->assertJsonPath('data.1.read', true)
        ->assertJsonPath('data.1.id', $first->id)
        ->assertJsonPath('data.0.path', '/aprobaciones');
});

it('marks all as read (CA-3)', function () {
    submitRequest();
    submitRequest();

    actingInCompany($this->approver, $this->company)->postJson('/api/v1/notifications/read-all')->assertOk()->assertJsonPath('meta.unread', 0);
    actingInCompany($this->approver, $this->company)->getJson('/api/v1/notifications')->assertJsonPath('meta.unread', 0);
});

it('scopes notifications by active company and by app (CA-4)', function () {
    submitRequest();
    $other = Company::factory()->create();
    $admin = User::factory()->memberOf($other, ['admin'])->create();
    $this->admin->companies()->attach($other->id);

    actingInCompany($this->admin, $this->company)->getJson('/api/v1/notifications')->assertJsonPath('meta.unread', 1);
    actingInCompany($this->admin, $other)->getJson('/api/v1/notifications')->assertJsonPath('meta.unread', 0)->assertJsonCount(0, 'data');
    $id = $this->admin->notifications()->value('id');
    actingInCompany($admin, $other)->postJson("/api/v1/notifications/{$id}/read")->assertNotFound();

    // Las del portal de proveedor no salen en Business y viceversa.
    actingInCompany($this->buyer, $this->company)->postJson("/api/v1/suppliers/{$this->supplier->id}/invite")->assertSuccessful();
    Sanctum::actingAs($this->supplierUser);
    $this->getJson('/api/v1/supplier/notifications')->assertJsonPath('meta.unread', 1)->assertJsonPath('data.0.kind', 'supplier_invited');
});

// Spec 039 · CA-7
it('answers 304 when nothing changed since the last poll and 200 after a change', function () {
    submitRequest();
    $first = actingInCompany($this->admin, $this->company)->getJson('/api/v1/notifications')->assertOk();
    $etag = $first->headers->get('ETag');
    expect($etag)->not->toBeNull();

    actingInCompany($this->admin, $this->company)->getJson('/api/v1/notifications', ['If-None-Match' => $etag])
        ->assertStatus(304)->assertNoContent(304);

    $id = $first->json('data.0.id');
    actingInCompany($this->admin, $this->company)->postJson("/api/v1/notifications/{$id}/read")->assertOk();
    actingInCompany($this->admin, $this->company)->getJson('/api/v1/notifications', ['If-None-Match' => $etag])
        ->assertOk()->assertJsonPath('meta.unread', 0);
});
