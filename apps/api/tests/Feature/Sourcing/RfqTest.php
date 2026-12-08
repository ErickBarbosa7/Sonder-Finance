<?php

// Spec 005 · RFQ y cotizaciones

use App\Domain\Companies\Models\Company;
use App\Domain\Suppliers\Models\Supplier;
use App\Models\User;
use App\Support\Notifications\AppNotification;
use Illuminate\Support\Facades\Notification;
use Illuminate\Testing\TestResponse;
use Laravel\Sanctum\Sanctum;

beforeEach(function () {
    Notification::fake();
    $this->company = Company::factory()->create(['name' => 'Constructora']);
    $this->employee = User::factory()->memberOf($this->company, ['requester'])->create();
    $this->approver = User::factory()->memberOf($this->company, ['admin'])->create();
    $this->buyer = User::factory()->memberOf($this->company, ['buyer'])->create();

    $this->aceros = Supplier::factory()->withUser()->create(['name' => 'Aceros']);
    $this->cementos = Supplier::factory()->withUser()->create(['name' => 'Cementos']);
    $this->outsider = Supplier::factory()->withUser()->create(['name' => 'Sin vínculo']);
    $this->company->suppliers()->attach([$this->aceros->id => ['status' => 'active'], $this->cementos->id => ['status' => 'active']]);

    $pr = actingInCompany($this->employee, $this->company)->postJson('/api/v1/purchase-requests', [
        'title' => 'Cemento y varilla', 'priority' => 'high', 'needed_by' => now()->addDays(7)->toDateString(),
        'items' => [
            ['description' => 'Cemento', 'quantity' => 100, 'unit' => 'saco', 'estimated_unit_price' => 220],
            ['description' => 'Varilla', 'quantity' => 10, 'unit' => 'pieza', 'estimated_unit_price' => 150],
        ],
    ])->json('data');
    $this->pr = $pr;
    actingInCompany($this->approver, $this->company)->postJson("/api/v1/purchase-requests/{$pr['id']}/approve")->assertOk();
});

function createRfq(array $overrides = []): TestResponse
{
    $t = test();

    return actingInCompany($t->buyer, $t->company)->postJson('/api/v1/rfqs', [
        'purchase_request_id' => $t->pr['id'],
        'due_at' => now()->addDays(3)->toIso8601String(),
        'supplier_ids' => [$t->aceros->id, $t->cementos->id],
        ...$overrides,
    ]);
}

function quote(Supplier $supplier, int $rfqId, array $prices, int $days = 5): TestResponse
{
    $t = test();
    Sanctum::actingAs($supplier->users->first());

    return $t->postJson("/api/v1/supplier/rfqs/{$rfqId}/quotation", [
        'tax_rate' => 16, 'delivery_days' => $days, 'payment_terms' => '30 días', 'valid_until' => now()->addDays(15)->toDateString(),
        'items' => [
            ['purchase_request_item_id' => $t->pr['items'][0]['id'], 'unit_price' => $prices[0]],
            ['purchase_request_item_id' => $t->pr['items'][1]['id'], 'unit_price' => $prices[1]],
        ],
    ]);
}

it('creates RFQ from approved request, moves request to in_sourcing and notifies (CA-1)', function () {
    createRfq()->assertCreated()
        ->assertJsonPath('data.folio', 'RFQ-00001')
        ->assertJsonPath('data.status', 'open')
        ->assertJsonCount(2, 'data.suppliers');

    actingInCompany($this->buyer, $this->company)->getJson("/api/v1/purchase-requests/{$this->pr['id']}")
        ->assertJsonPath('data.status', 'in_sourcing');
    Notification::assertSentTo($this->aceros->users->first(), AppNotification::class, fn ($n) => $n->kind === 'rfq_received');
});

it('rejects RFQ for non approved request and non buyers', function () {
    createRfq()->assertCreated();
    createRfq()->assertStatus(409); // ya está en cotización

    actingInCompany($this->employee, $this->company)->postJson('/api/v1/rfqs', [])->assertForbidden();
});

it('only invites active linked suppliers (CA-9)', function () {
    createRfq(['supplier_ids' => [$this->aceros->id, $this->outsider->id]])
        ->assertUnprocessable()->assertJsonPath('errors.supplier_ids.0', 'Solo puedes invitar proveedores activos de tu empresa.');
});

it('supplier sees RFQ items without competitors and marks viewed (CA-2)', function () {
    $id = createRfq()->json('data.id');
    Sanctum::actingAs($this->aceros->users->first());

    $this->getJson('/api/v1/supplier/rfqs')->assertOk()->assertJsonCount(1, 'data')->assertJsonPath('data.0.invite_status', 'invited');
    $this->getJson("/api/v1/supplier/rfqs/{$id}")
        ->assertOk()
        ->assertJsonPath('data.company.name', 'Constructora')
        ->assertJsonCount(2, 'data.request.items')
        ->assertJsonPath('data.invite_status', 'viewed')
        ->assertJsonMissingPath('data.suppliers');
});

it('submits quotation computing totals (CA-3)', function () {
    $id = createRfq()->json('data.id');

    quote($this->aceros, $id, [210, 150])->assertCreated()->assertJsonPath('data.total', '26100.00'); // (21000+1500)*1.16

    $this->getJson("/api/v1/supplier/rfqs/{$id}")
        ->assertJsonPath('data.quotation.subtotal', '22500.00')
        ->assertJsonPath('data.quotation.tax', '3600.00')
        ->assertJsonPath('data.invite_status', 'quoted');
    Notification::assertSentTo($this->buyer, AppNotification::class, fn ($n) => $n->kind === 'quotation_received');

    quote($this->aceros, $id, [200, 140])->assertCreated(); // 021 · CA-5: el proveedor puede corregir antes de la fecha límite
});

it('requires prices for all items (RN-4)', function () {
    $id = createRfq()->json('data.id');
    Sanctum::actingAs($this->aceros->users->first());

    $this->postJson("/api/v1/supplier/rfqs/{$id}/quotation", [
        'tax_rate' => 16, 'delivery_days' => 3, 'payment_terms' => 'Contado', 'valid_until' => now()->addDay()->toDateString(),
        'items' => [['purchase_request_item_id' => $this->pr['items'][0]['id'], 'unit_price' => 200]],
    ])->assertUnprocessable()->assertJsonPath('errors.items.0', 'Cotiza todos los artículos de la solicitud.');
});

it('blocks quotes after due date (CA-4)', function () {
    $id = createRfq()->json('data.id');
    $this->travel(4)->days();

    quote($this->aceros, $id, [210, 150])->assertStatus(409)->assertJsonPath('message', 'La fecha límite para cotizar ya pasó.');
});

it('returns 404 to suppliers not invited (CA-5)', function () {
    $id = createRfq()->json('data.id');
    Sanctum::actingAs($this->outsider->users->first());

    $this->getJson("/api/v1/supplier/rfqs/{$id}")->assertNotFound();
    $this->getJson('/api/v1/supplier/rfqs')->assertJsonCount(0, 'data');
    quote($this->outsider, $id, [1, 1])->assertNotFound();
});

it('builds comparison with badges and diffs without auto selection (CA-6)', function () {
    $id = createRfq()->json('data.id');
    quote($this->aceros, $id, [220, 150], 7);   // 22000+1500 = 23500 → 27260
    quote($this->cementos, $id, [210, 160], 3); // 21000+1600 = 22600 → 26216

    $res = actingInCompany($this->buyer, $this->company)->getJson("/api/v1/rfqs/{$id}/comparison")->assertOk();

    $res->assertJsonPath('data.summary.received', 2)
        ->assertJsonPath('data.summary.best_total', '26216.00')
        ->assertJsonPath('data.quotations.0.supplier.name', 'Cementos')
        ->assertJsonPath('data.quotations.0.badges', ['best_price', 'fastest'])
        ->assertJsonPath('data.quotations.1.diff_vs_best', '1044.00')
        ->assertJsonPath('data.quotations.1.diff_pct', 4)
        ->assertJsonPath('data.quotations.0.status', 'submitted')
        ->assertJsonPath('data.quotations.1.status', 'submitted');

    $rows = $res->json('data.rows');
    $cementosQ = $res->json('data.quotations.0.quotation_id');
    $acerosQ = $res->json('data.quotations.1.quotation_id');
    expect($rows[0]['prices'][$cementosQ]['is_best'])->toBeTrue()   // cemento: 210 < 220
        ->and($rows[1]['prices'][$acerosQ]['is_best'])->toBeTrue(); // varilla: 150 < 160
});

it('awards a quotation discarding the rest and notifies all (CA-7)', function () {
    $id = createRfq()->json('data.id');
    $a = quote($this->aceros, $id, [220, 150])->json('data.id');
    $c = quote($this->cementos, $id, [210, 160])->json('data.id');

    actingInCompany($this->buyer, $this->company)->postJson("/api/v1/rfqs/{$id}/award", ['quotation_id' => $a, 'reason' => 'Mejor calidad de varilla'])
        ->assertOk()->assertJsonPath('data.status', 'awarded')->assertJsonPath('data.awarded_quotation_id', $a);

    $cmp = actingInCompany($this->buyer, $this->company)->getJson("/api/v1/rfqs/{$id}/comparison");
    expect(collect($cmp->json('data.quotations'))->pluck('status', 'quotation_id')->all())
        ->toBe([$c => 'discarded', $a => 'selected']);

    Notification::assertSentTo($this->aceros->users->first(), AppNotification::class, fn ($n) => $n->kind === 'quotation_selected');
    Notification::assertSentTo($this->cementos->users->first(), AppNotification::class, fn ($n) => $n->kind === 'quotation_discarded');

    actingInCompany($this->buyer, $this->company)->postJson("/api/v1/rfqs/{$id}/award", ['quotation_id' => $c])->assertStatus(409);
});

it('supplier can decline (CA-8)', function () {
    $id = createRfq()->json('data.id');
    Sanctum::actingAs($this->aceros->users->first());

    $this->postJson("/api/v1/supplier/rfqs/{$id}/decline")->assertOk()->assertJsonPath('data.status', 'declined');
    actingInCompany($this->buyer, $this->company)->getJson("/api/v1/rfqs/{$id}/comparison")
        ->assertJsonPath('data.pending_suppliers.0.status', 'declined');
});

it('cancelling RFQ returns request to approved (CA-10)', function () {
    $id = createRfq()->json('data.id');

    actingInCompany($this->buyer, $this->company)->postJson("/api/v1/rfqs/{$id}/cancel")->assertOk()->assertJsonPath('data.status', 'cancelled');
    actingInCompany($this->buyer, $this->company)->getJson("/api/v1/purchase-requests/{$this->pr['id']}")->assertJsonPath('data.status', 'approved');
});

it('shows the request status on a cancelled RFQ so the buyer can quote again (spec 074 · CA-2)', function () {
    $id = createRfq()->json('data.id');
    actingInCompany($this->buyer, $this->company)->postJson("/api/v1/rfqs/{$id}/cancel")->assertOk();

    actingInCompany($this->buyer, $this->company)->getJson("/api/v1/rfqs/{$id}/comparison")
        ->assertJsonPath('data.rfq.purchase_request.status', 'approved')
        ->assertJsonPath('data.rfq.purchase_request.purchase_order_id', null);
});

it('isolates RFQs between companies', function () {
    $id = createRfq()->json('data.id');
    $other = Company::factory()->create();
    $admin = User::factory()->memberOf($other, ['admin'])->create();

    actingInCompany($admin, $other)->getJson("/api/v1/rfqs/{$id}")->assertNotFound();
    actingInCompany($admin, $other)->getJson("/api/v1/rfqs/{$id}/comparison")->assertNotFound();
    actingInCompany($admin, $other)->getJson('/api/v1/rfqs')->assertJsonCount(0, 'data');
});
