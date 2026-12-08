<?php

// Spec 006 · Órdenes de compra y recepción

use App\Domain\Companies\Models\Company;
use App\Domain\Orders\Actions\RenderOrderPdf;
use App\Domain\Orders\Models\PurchaseOrder;
use App\Domain\Orders\Models\PurchaseOrderItem;
use App\Domain\Suppliers\Models\Supplier;
use App\Models\User;
use App\Support\Notifications\AppNotification;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Notification;
use Illuminate\Testing\TestResponse;
use Laravel\Sanctum\Sanctum;

beforeEach(function () {
    Notification::fake();
    $this->company = Company::factory()->create(['name' => 'Constructora', 'legal_name' => 'Constructora SA de CV', 'rfc' => 'CON010101AAA']);
    $this->employee = User::factory()->memberOf($this->company, ['requester'])->create();
    $this->approver = User::factory()->memberOf($this->company, ['admin'])->create();
    $this->buyer = User::factory()->memberOf($this->company, ['buyer'])->create();

    $this->aceros = Supplier::factory()->withUser()->create(['name' => 'Aceros', 'legal_name' => 'Aceros del Norte SA']);
    $this->cementos = Supplier::factory()->withUser()->create(['name' => 'Cementos']);
    $this->outsider = Supplier::factory()->withUser()->create(['name' => 'Sin vínculo']);
    $this->company->suppliers()->attach([$this->aceros->id => ['status' => 'active'], $this->cementos->id => ['status' => 'active']]);

    $this->pr = actingInCompany($this->employee, $this->company)->postJson('/api/v1/purchase-requests', [
        'title' => 'Cemento y varilla', 'priority' => 'high', 'needed_by' => now()->addDays(7)->toDateString(),
        'items' => [
            ['description' => 'Cemento', 'quantity' => 100, 'unit' => 'saco', 'estimated_unit_price' => 220],
            ['description' => 'Varilla', 'quantity' => 10, 'unit' => 'pieza', 'estimated_unit_price' => 150],
        ],
    ])->json('data');
    actingInCompany($this->approver, $this->company)->postJson("/api/v1/purchase-requests/{$this->pr['id']}/approve")->assertOk();
});

/** Crea RFQ, cotiza Aceros y la adjudica. Devuelve el id de la cotización elegida. */
function awardedQuotation(): int
{
    $t = test();
    $rfq = actingInCompany($t->buyer, $t->company)->postJson('/api/v1/rfqs', [
        'purchase_request_id' => $t->pr['id'], 'due_at' => now()->addDays(3)->toIso8601String(), 'supplier_ids' => [$t->aceros->id],
    ])->json('data.id');

    Sanctum::actingAs($t->aceros->users->first());
    $quotation = $t->postJson("/api/v1/supplier/rfqs/{$rfq}/quotation", [
        'tax_rate' => 16, 'delivery_days' => 5, 'payment_terms' => '30 días', 'valid_until' => now()->addDays(15)->toDateString(),
        'items' => [
            ['purchase_request_item_id' => $t->pr['items'][0]['id'], 'unit_price' => 210],
            ['purchase_request_item_id' => $t->pr['items'][1]['id'], 'unit_price' => 150],
        ],
    ])->json('data.id');

    actingInCompany($t->buyer, $t->company)->postJson("/api/v1/rfqs/{$rfq}/award", ['quotation_id' => $quotation])->assertOk();

    return $quotation;
}

function directOrder(array $overrides = []): TestResponse
{
    $t = test();

    return actingInCompany($t->buyer, $t->company)->postJson('/api/v1/purchase-orders', [
        'purchase_request_id' => $t->pr['id'], 'supplier_id' => $t->cementos->id, 'tax_rate' => 16, 'payment_terms' => 'Contado',
        'items' => [
            ['purchase_request_item_id' => $t->pr['items'][0]['id'], 'unit_price' => 200],
            ['purchase_request_item_id' => $t->pr['items'][1]['id'], 'unit_price' => 100],
        ],
        ...$overrides,
    ]);
}

/** Spec 059: el proveedor marca la entrega antes de que la empresa registre lo recibido. */
function deliver(int $orderId): void
{
    $t = test();
    $status = actingInCompany($t->buyer, $t->company)->getJson("/api/v1/purchase-orders/{$orderId}")->json('data.status');
    $steps = ['issued' => ['accepted', 'in_progress', 'delivered'], 'accepted' => ['in_progress', 'delivered'], 'in_progress' => ['delivered']][$status] ?? [];
    if ($steps === []) {
        return;
    }
    Sanctum::actingAs($t->cementos->users->first());
    foreach ($steps as $step) {
        $t->postJson("/api/v1/supplier/purchase-orders/{$orderId}/status", ['status' => $step])->assertOk();
    }
}

function receive(int $orderId, array $quantities): TestResponse
{
    $t = test();
    deliver($orderId);
    $items = actingInCompany($t->buyer, $t->company)->getJson("/api/v1/purchase-orders/{$orderId}")->json('data.items');

    return actingInCompany($t->buyer, $t->company)->postJson("/api/v1/purchase-orders/{$orderId}/receipts", [
        'items' => collect($items)->values()->map(fn ($i, $k) => ['purchase_order_item_id' => $i['id'], 'quantity' => $quantities[$k]])->all(),
    ]);
}

it('issues order from selected quotation copying prices (CA-1)', function () {
    $quotation = awardedQuotation();

    $res = actingInCompany($this->buyer, $this->company)->postJson('/api/v1/purchase-orders', ['quotation_id' => $quotation])
        ->assertCreated()
        ->assertJsonPath('data.folio', 'OC-00001')
        ->assertJsonPath('data.status', 'issued')
        ->assertJsonPath('data.supplier.name', 'Aceros')
        ->assertJsonPath('data.quotation_id', $quotation)
        ->assertJsonPath('data.items.0.unit_price', '210.00')
        ->assertJsonPath('data.total', '26100.00')
        ->assertJsonPath('data.delivery_days', 5);

    actingInCompany($this->buyer, $this->company)->getJson("/api/v1/purchase-orders/{$res->json('data.id')}/pdf")
        ->assertOk()->assertHeader('content-type', 'application/pdf');
    actingInCompany($this->buyer, $this->company)->getJson("/api/v1/purchase-requests/{$this->pr['id']}")
        ->assertJsonPath('data.status', 'ordered');
    Notification::assertSentTo($this->aceros->users->first(), AppNotification::class, fn ($n) => $n->kind === 'order_issued');

    // RN-5: una OC por solicitud.
    actingInCompany($this->buyer, $this->company)->postJson('/api/v1/purchase-orders', ['quotation_id' => $quotation])->assertStatus(409);
});

it('rejects order from a quotation that was not selected', function () {
    $rfq = actingInCompany($this->buyer, $this->company)->postJson('/api/v1/rfqs', [
        'purchase_request_id' => $this->pr['id'], 'due_at' => now()->addDays(3)->toIso8601String(), 'supplier_ids' => [$this->aceros->id],
    ])->json('data.id');
    Sanctum::actingAs($this->aceros->users->first());
    $q = $this->postJson("/api/v1/supplier/rfqs/{$rfq}/quotation", [
        'tax_rate' => 16, 'delivery_days' => 5, 'payment_terms' => '30 días', 'valid_until' => now()->addDays(15)->toDateString(),
        'items' => [
            ['purchase_request_item_id' => $this->pr['items'][0]['id'], 'unit_price' => 210],
            ['purchase_request_item_id' => $this->pr['items'][1]['id'], 'unit_price' => 150],
        ],
    ])->json('data.id');

    actingInCompany($this->buyer, $this->company)->postJson('/api/v1/purchase-orders', ['quotation_id' => $q])->assertStatus(409);
});

it('creates direct purchase without quotation (CA-2)', function () {
    directOrder()->assertCreated()
        ->assertJsonPath('data.quotation_id', null)
        ->assertJsonPath('data.subtotal', '21000.00')
        ->assertJsonPath('data.total', '24360.00');
});

it('validates direct purchase supplier, prices and roles (RN-1, RN-6)', function () {
    directOrder(['supplier_id' => $this->outsider->id])->assertUnprocessable()->assertJsonValidationErrors('supplier_id');
    directOrder(['items' => [['purchase_request_item_id' => $this->pr['items'][0]['id'], 'unit_price' => 200]]])
        ->assertUnprocessable()->assertJsonPath('errors.items.0', 'Escribe el precio de todos los artículos de la solicitud.');
    directOrder(['tax_rate' => 10])->assertUnprocessable();

    actingInCompany($this->employee, $this->company)->postJson('/api/v1/purchase-orders', [])->assertForbidden();
});

it('lets supplier accept and advance one step at a time (CA-3, RN-3)', function () {
    $id = directOrder()->json('data.id');
    Sanctum::actingAs($this->cementos->users->first());

    $this->getJson('/api/v1/supplier/purchase-orders')->assertOk()->assertJsonCount(1, 'data');
    $this->postJson("/api/v1/supplier/purchase-orders/{$id}/status", ['status' => 'delivered'])->assertStatus(409);
    $this->postJson("/api/v1/supplier/purchase-orders/{$id}/status", ['status' => 'accepted'])->assertOk()->assertJsonPath('data.status', 'accepted');
    $this->postJson("/api/v1/supplier/purchase-orders/{$id}/status", ['status' => 'in_progress'])->assertOk();
    $this->postJson("/api/v1/supplier/purchase-orders/{$id}/status", ['status' => 'delivered'])->assertOk()->assertJsonPath('data.next_supplier_status', null);
    $this->postJson("/api/v1/supplier/purchase-orders/{$id}/status", ['status' => 'closed'])->assertStatus(409);
    $this->getJson("/api/v1/supplier/purchase-orders/{$id}/pdf")->assertOk();
});

it('hides orders from other suppliers', function () {
    $id = directOrder()->json('data.id');
    Sanctum::actingAs($this->aceros->users->first());

    $this->getJson("/api/v1/supplier/purchase-orders/{$id}")->assertNotFound();
    $this->postJson("/api/v1/supplier/purchase-orders/{$id}/status", ['status' => 'accepted'])->assertNotFound();
    $this->getJson('/api/v1/supplier/purchase-orders')->assertJsonCount(0, 'data');
});

it('registers partial receipt keeping order open (CA-4)', function () {
    $id = directOrder()->json('data.id');

    receive($id, [60, 10])->assertOk()
        ->assertJsonPath('data.status', 'delivered')
        ->assertJsonPath('data.items.0.received_quantity', '60.00')
        ->assertJsonPath('data.items.0.pending_quantity', '40.00')
        ->assertJsonPath('data.receipts.0.status', 'partial');
});

it('rejects receiving more than pending (RN-4)', function () {
    $id = directOrder()->json('data.id');
    receive($id, [60, 0])->assertOk();

    receive($id, [41, 0])->assertUnprocessable()->assertJsonValidationErrors('items.0.quantity');
    receive($id, [0, 0])->assertUnprocessable();
});

it('closes order and completes request when everything arrived (CA-5)', function () {
    $id = directOrder()->json('data.id');
    receive($id, [60, 10])->assertOk();

    receive($id, [40, 0])->assertOk()
        ->assertJsonPath('data.status', 'closed')
        ->assertJsonPath('data.receipts.1.status', 'complete');
    actingInCompany($this->buyer, $this->company)->getJson("/api/v1/purchase-requests/{$this->pr['id']}")
        ->assertJsonPath('data.status', 'completed');
    Notification::assertSentTo($this->employee, AppNotification::class, fn ($n) => $n->kind === 'order_completed');

    receive($id, [1, 0])->assertStatus(409);
});

it('records every status change in the timeline (CA-6)', function () {
    $id = directOrder()->json('data.id');
    Sanctum::actingAs($this->cementos->users->first());
    $this->postJson("/api/v1/supplier/purchase-orders/{$id}/status", ['status' => 'accepted'])->assertOk();
    receive($id, [100, 10])->assertOk();

    $timeline = actingInCompany($this->buyer, $this->company)->getJson("/api/v1/purchase-orders/{$id}")->json('data.timeline');
    expect(collect($timeline)->pluck('status')->all())->toBe(['issued', 'accepted', 'in_progress', 'delivered', 'closed'])
        ->and($timeline[0]['by'])->toBe($this->buyer->name)
        ->and($timeline[1]['by'])->toBe($this->cementos->users->first()->name)
        ->and($timeline[4]['at'])->not->toBeNull();
});

it('renders PDF with company, supplier, folio, items, totals and terms (CA-7)', function () {
    $id = awardedQuotation();
    $orderId = actingInCompany($this->buyer, $this->company)->postJson('/api/v1/purchase-orders', ['quotation_id' => $id])->json('data.id');

    $html = app(RenderOrderPdf::class)->html(PurchaseOrder::findOrFail($orderId));

    expect($html)->toContain('Constructora SA de CV', 'CON010101AAA', 'Aceros del Norte SA', 'OC-00001',
        'Cemento', 'Varilla', '$22,500.00', '$3,600.00', '$26,100.00', '30 días', '5 días');
});

it('isolates orders between companies', function () {
    $id = directOrder()->json('data.id');
    $other = Company::factory()->create();
    $admin = User::factory()->memberOf($other, ['admin'])->create();

    actingInCompany($admin, $other)->getJson("/api/v1/purchase-orders/{$id}")->assertNotFound();
    actingInCompany($admin, $other)->getJson('/api/v1/purchase-orders')->assertJsonCount(0, 'data');
    actingInCompany($admin, $other)->postJson("/api/v1/purchase-orders/{$id}/receipts", ['items' => [['purchase_order_item_id' => 1, 'quantity' => 1]]])->assertNotFound();
});

it('links request and RFQ to their order', function () {
    $quotation = awardedQuotation();
    $orderId = actingInCompany($this->buyer, $this->company)->postJson('/api/v1/purchase-orders', ['quotation_id' => $quotation])->json('data.id');

    actingInCompany($this->buyer, $this->company)->getJson("/api/v1/purchase-requests/{$this->pr['id']}")->assertJsonPath('data.purchase_order_id', $orderId);
    $rfq = actingInCompany($this->buyer, $this->company)->getJson('/api/v1/rfqs')->json('data.0.id');
    actingInCompany($this->buyer, $this->company)->getJson("/api/v1/rfqs/{$rfq}")->assertJsonPath('data.purchase_request.purchase_order_id', $orderId);
});

// ── Spec 022 · Órdenes y entregas del proveedor ──────────────────────────────

function deliveredByCementos(?string $note = null): int
{
    $id = directOrder()->json('data.id');
    Sanctum::actingAs(test()->cementos->users->first());
    foreach (['accepted', 'in_progress'] as $step) {
        test()->postJson("/api/v1/supplier/purchase-orders/{$id}/status", ['status' => $step])->assertOk();
    }
    test()->postJson("/api/v1/supplier/purchase-orders/{$id}/status", ['status' => 'delivered', 'note' => $note])->assertOk();

    return $id;
}

it('keeps a delivery note that the company sees in the timeline and in the notification (022 · CA-3)', function () {
    $id = deliveredByCementos('Guía DHL 4455 · 3 tarimas');

    $timeline = actingInCompany($this->buyer, $this->company)->getJson("/api/v1/purchase-orders/{$id}")->assertOk()->json('data.timeline');
    expect(collect($timeline)->firstWhere('status', 'delivered')['comment'])->toBe('Guía DHL 4455 · 3 tarimas');
    Notification::assertSentTo($this->buyer, AppNotification::class, fn ($n) => $n->kind === 'order_delivered' && str_contains($n->toArray($this->buyer)['body'], 'Guía DHL 4455'));
});

it('works without a delivery note and ignores notes on other steps (022 · CA-3)', function () {
    $id = directOrder()->json('data.id');
    Sanctum::actingAs($this->cementos->users->first());
    $this->postJson("/api/v1/supplier/purchase-orders/{$id}/status", ['status' => 'accepted', 'note' => 'esto no se guarda'])->assertOk();
    $timeline = $this->getJson("/api/v1/supplier/purchase-orders/{$id}")->json('data.timeline');
    expect(collect($timeline)->pluck('comment')->filter()->all())->toBe([]);
});

it('limits the delivery note to 300 characters (022 · CA-3)', function () {
    $id = directOrder()->json('data.id');
    Sanctum::actingAs($this->cementos->users->first());
    $this->postJson("/api/v1/supplier/purchase-orders/{$id}/status", ['status' => 'accepted', 'note' => str_repeat('a', 301)])
        ->assertUnprocessable()->assertJsonValidationErrors('note');
});

it('shows the supplier what the company received and what is still missing (022 · CA-2, CA-4)', function () {
    $id = deliveredByCementos();
    $items = actingInCompany($this->buyer, $this->company)->getJson("/api/v1/purchase-orders/{$id}")->json('data.items');
    receive($id, [40, 5])->assertOk();

    Sanctum::actingAs($this->cementos->users->first());
    $data = $this->getJson("/api/v1/supplier/purchase-orders/{$id}")->assertOk()->json('data');
    expect($data['receipts'])->toHaveCount(1)->and($data['receipts'][0]['status'])->toBe('partial')
        ->and(collect($data['items'])->pluck('received_quantity')->map(fn ($q) => (float) $q)->all())->toBe([40.0, 5.0])
        ->and(collect($data['items'])->pluck('pending_quantity')->map(fn ($q) => (float) $q)->all())->toBe([60.0, 5.0])
        ->and(collect($data['timeline'])->pluck('comment'))->toContain('Recepción parcial registrada.');
    expect($items)->toHaveCount(2);

    receive($id, [60, 5])->assertOk();
    Sanctum::actingAs($this->cementos->users->first());
    $closed = $this->getJson("/api/v1/supplier/purchase-orders/{$id}")->json('data');
    expect($closed['status'])->toBe('closed')->and($closed['receipts'])->toHaveCount(2);
});

it('never shows another supplier the receipts of an order (022 · RN aislamiento)', function () {
    $id = deliveredByCementos();
    receive($id, [10, 1])->assertOk();

    Sanctum::actingAs($this->aceros->users->first());
    $this->getJson("/api/v1/supplier/purchase-orders/{$id}")->assertNotFound();
    expect($this->getJson('/api/v1/supplier/purchase-orders')->json('data'))->toBe([]);
});

it('reopens a closed order to its previous state and logs the reason (CA-8)', function () {
    $id = directOrder()->json('data.id');
    Sanctum::actingAs($this->cementos->users->first());
    $this->postJson("/api/v1/supplier/purchase-orders/{$id}/status", ['status' => 'accepted'])->assertOk();
    receive($id, [100, 10])->assertOk()->assertJsonPath('data.status', 'closed');

    $first = actingInCompany($this->buyer, $this->company)->getJson("/api/v1/purchase-orders/{$id}")->json('data.items.0.id');
    actingInCompany($this->buyer, $this->company)->postJson("/api/v1/purchase-orders/{$id}/reopen", ['reason' => 'Llegó dañado', 'items' => [['purchase_order_item_id' => $first, 'quantity' => 3]]])
        ->assertOk()->assertJsonPath('data.status', 'in_progress');
    actingInCompany($this->buyer, $this->company)->getJson("/api/v1/purchase-requests/{$this->pr['id']}")
        ->assertJsonPath('data.status', 'ordered');

    $timeline = actingInCompany($this->buyer, $this->company)->getJson("/api/v1/purchase-orders/{$id}")->json('data.timeline');
    $last = end($timeline);
    expect($last['status'])->toBe('in_progress')->and($last['comment'])->toContain('Llegó dañado')->and($last['by'])->toBe($this->buyer->name);
    Notification::assertSentTo($this->cementos->users->first(), AppNotification::class, fn ($n) => $n->kind === 'order_reopened');
});

it('refuses to reopen open orders, without reason or without a buying role (CA-9)', function () {
    $id = directOrder()->json('data.id');
    actingInCompany($this->buyer, $this->company)->postJson("/api/v1/purchase-orders/{$id}/reopen", ['reason' => 'Prueba'])->assertStatus(409);

    receive($id, [100, 10])->assertOk();
    actingInCompany($this->buyer, $this->company)->postJson("/api/v1/purchase-orders/{$id}/reopen", [])->assertUnprocessable()->assertJsonValidationErrors('reason');
    actingInCompany($this->employee, $this->company)->postJson("/api/v1/purchase-orders/{$id}/reopen", ['reason' => 'Prueba'])->assertForbidden();
});

it('refuses to reopen a fully received order without saying what is missing (spec 058 · CA-2)', function () {
    $id = directOrder()->json('data.id');
    receive($id, [100, 10])->assertOk()->assertJsonPath('data.status', 'closed');

    actingInCompany($this->buyer, $this->company)->postJson("/api/v1/purchase-orders/{$id}/reopen", ['reason' => 'Faltaron sacos'])
        ->assertUnprocessable()->assertJsonValidationErrors('items');
    actingInCompany($this->buyer, $this->company)->getJson("/api/v1/purchase-orders/{$id}")->assertJsonPath('data.status', 'closed');
});

it('leaves the returned quantity pending, logs an adjustment and lets the order close again (spec 058 · CA-3, CA-4, CA-5)', function () {
    $id = directOrder()->json('data.id');
    receive($id, [100, 10])->assertOk();
    $first = actingInCompany($this->buyer, $this->company)->getJson("/api/v1/purchase-orders/{$id}")->json('data.items.0.id');

    $order = actingInCompany($this->buyer, $this->company)->postJson("/api/v1/purchase-orders/{$id}/reopen", [
        'reason' => 'Faltaron 3 sacos', 'items' => [['purchase_order_item_id' => $first, 'quantity' => 3]],
    ])->assertOk();
    $cement = collect($order->json('data.items'))->firstWhere('id', $first);
    expect($cement['pending_quantity'])->toBe('3.00')->and($cement['received_quantity'])->toBe('97.00');
    $adjustment = collect($order->json('data.receipts'))->firstWhere('status', 'adjustment');
    expect($adjustment['notes'])->toBe('Faltaron 3 sacos')->and((float) $adjustment['items'][0]['quantity'])->toBe(-3.0);
    expect(collect($order->json('data.receipts'))->where('status', '!=', 'adjustment'))->toHaveCount(1);
    Notification::assertSentTo($this->cementos->users->first(), AppNotification::class, fn ($n) => $n->kind === 'order_reopened');

    // Spec 072: el proveedor reenvía lo que faltó antes de que se reciba.
    Sanctum::actingAs($this->cementos->users->first());
    $this->postJson("/api/v1/supplier/purchase-orders/{$id}/status", ['status' => 'delivered'])->assertOk();
    actingInCompany($this->buyer, $this->company)->postJson("/api/v1/purchase-orders/{$id}/receipts", [
        'items' => [['purchase_order_item_id' => $first, 'quantity' => 3]],
    ])->assertOk()->assertJsonPath('data.status', 'closed');
});

it('rejects returning more than what was received (spec 058 · CA-6)', function () {
    $id = directOrder()->json('data.id');
    receive($id, [100, 10])->assertOk();
    $first = actingInCompany($this->buyer, $this->company)->getJson("/api/v1/purchase-orders/{$id}")->json('data.items.0.id');

    actingInCompany($this->buyer, $this->company)->postJson("/api/v1/purchase-orders/{$id}/reopen", [
        'reason' => 'Prueba', 'items' => [['purchase_order_item_id' => $first, 'quantity' => 101]],
    ])->assertUnprocessable()->assertJsonValidationErrors('items.0.quantity');
});

it('corrects the receipt of an order that is open but already fully received (spec 058 · CA-7)', function () {
    $id = directOrder()->json('data.id');
    receive($id, [100, 10])->assertOk();
    $first = actingInCompany($this->buyer, $this->company)->getJson("/api/v1/purchase-orders/{$id}")->json('data.items.0.id');
    actingInCompany($this->buyer, $this->company)->postJson("/api/v1/purchase-orders/{$id}/reopen", [
        'reason' => 'Faltaron 3 sacos', 'items' => [['purchase_order_item_id' => $first, 'quantity' => 3]],
    ])->assertOk();
    // Estado heredado: orden abierta sin nada pendiente.
    PurchaseOrderItem::query()->where('purchase_order_id', $id)->update(['received_quantity' => DB::raw('quantity')]);

    $corrected = actingInCompany($this->buyer, $this->company)->postJson("/api/v1/purchase-orders/{$id}/reopen", [
        'reason' => 'Se recibió de más', 'items' => [['purchase_order_item_id' => $first, 'quantity' => 5]],
    ])->assertOk();
    $cement = collect($corrected->json('data.items'))->firstWhere('id', $first);
    expect($cement['pending_quantity'])->toBe('5.00');
});

it('refuses to reopen or correct an order that still has goods to receive (spec 058 · CA-8)', function () {
    $id = directOrder()->json('data.id');
    receive($id, [40, 0])->assertOk();
    $first = actingInCompany($this->buyer, $this->company)->getJson("/api/v1/purchase-orders/{$id}")->json('data.items.0.id');

    actingInCompany($this->buyer, $this->company)->postJson("/api/v1/purchase-orders/{$id}/reopen", [
        'reason' => 'Prueba', 'items' => [['purchase_order_item_id' => $first, 'quantity' => 10]],
    ])->assertStatus(409);
});

it('refuses to register a receipt until the supplier marks the delivery (spec 059 · CA-1)', function () {
    $id = directOrder()->json('data.id');
    $items = actingInCompany($this->buyer, $this->company)->getJson("/api/v1/purchase-orders/{$id}")->json('data.items');
    $payload = ['items' => [['purchase_order_item_id' => $items[0]['id'], 'quantity' => 1]]];

    foreach (['issued', 'accepted', 'in_progress'] as $step) {
        if ($step !== 'issued') {
            Sanctum::actingAs($this->cementos->users->first());
            $this->postJson("/api/v1/supplier/purchase-orders/{$id}/status", ['status' => $step])->assertOk();
        }
        actingInCompany($this->buyer, $this->company)->postJson("/api/v1/purchase-orders/{$id}/receipts", $payload)
            ->assertStatus(409)->assertJsonPath('message', 'El proveedor aún no marca la orden como entregada.');
    }

    expect(PurchaseOrderItem::query()->where('purchase_order_id', $id)->sum('received_quantity'))->toEqual(0);

    Sanctum::actingAs($this->cementos->users->first());
    $this->postJson("/api/v1/supplier/purchase-orders/{$id}/status", ['status' => 'delivered'])->assertOk();
    actingInCompany($this->buyer, $this->company)->postJson("/api/v1/purchase-orders/{$id}/receipts", $payload)->assertOk();
});

it('lists only open orders with goods left to receive when pending_receipt is set (spec 052 · CA-1, CA-2)', function () {
    $open = directOrder()->json('data.id');

    $other = actingInCompany($this->employee, $this->company)->postJson('/api/v1/purchase-requests', [
        'title' => 'Pintura', 'priority' => 'high', 'needed_by' => now()->addDays(7)->toDateString(),
        'items' => [['description' => 'Pintura', 'quantity' => 10, 'unit' => 'cubeta', 'estimated_unit_price' => 900]],
    ])->json('data');
    actingInCompany($this->approver, $this->company)->postJson("/api/v1/purchase-requests/{$other['id']}/approve")->assertOk();
    $closed = actingInCompany($this->buyer, $this->company)->postJson('/api/v1/purchase-orders', [
        'purchase_request_id' => $other['id'], 'supplier_id' => $this->cementos->id, 'tax_rate' => 16, 'payment_terms' => 'Contado',
        'items' => [['purchase_request_item_id' => $other['items'][0]['id'], 'unit_price' => 800]],
    ])->assertCreated()->json('data.id');
    deliver($closed);
    $itemId = actingInCompany($this->buyer, $this->company)->getJson("/api/v1/purchase-orders/{$closed}")->json('data.items.0.id');
    actingInCompany($this->buyer, $this->company)->postJson("/api/v1/purchase-orders/{$closed}/receipts", [
        'items' => [['purchase_order_item_id' => $itemId, 'quantity' => 10]],
    ])->assertOk()->assertJsonPath('data.status', 'closed');

    $ids = actingInCompany($this->buyer, $this->company)->getJson('/api/v1/purchase-orders?pending_receipt=1')->assertOk()->json('data.*.id');
    deliver($open);
    $ids = actingInCompany($this->buyer, $this->company)->getJson('/api/v1/purchase-orders?pending_receipt=1')->assertOk()->json('data.*.id');
    expect($ids)->toContain($open)->not->toContain($closed);

    $all = actingInCompany($this->buyer, $this->company)->getJson('/api/v1/purchase-orders')->json('data.*.id');
    expect($all)->toContain($closed);
});

it('hides orders the supplier has not delivered from pending_receipt (spec 059 · CA-5)', function () {
    $id = directOrder()->json('data.id');

    actingInCompany($this->buyer, $this->company)->getJson('/api/v1/purchase-orders?pending_receipt=1')->assertOk()->assertJsonCount(0, 'data');
    deliver($id);
    actingInCompany($this->buyer, $this->company)->getJson('/api/v1/purchase-orders?pending_receipt=1')->assertOk()->assertJsonPath('data.0.id', $id);
});

it('keeps an order with a partial receipt in pending_receipt (spec 052 · CA-3)', function () {
    $id = directOrder()->json('data.id');
    receive($id, [60, 10])->assertOk();

    actingInCompany($this->buyer, $this->company)->getJson('/api/v1/purchase-orders?pending_receipt=1')->assertOk()->assertJsonPath('data.0.id', $id);
});

it('spec 072 · CA-1 a reopened order with shortfalls lets the supplier deliver again', function () {
    $id = directOrder()->json('data.id');
    Sanctum::actingAs($this->cementos->users->first());
    $this->postJson("/api/v1/supplier/purchase-orders/{$id}/status", ['status' => 'accepted'])->assertOk();
    receive($id, [100, 10])->assertOk()->assertJsonPath('data.status', 'closed');
    $first = actingInCompany($this->buyer, $this->company)->getJson("/api/v1/purchase-orders/{$id}")->json('data.items.0.id');
    actingInCompany($this->buyer, $this->company)->postJson("/api/v1/purchase-orders/{$id}/reopen", ['reason' => 'Faltaron 3', 'items' => [['purchase_order_item_id' => $first, 'quantity' => 3]]])->assertOk();

    Sanctum::actingAs($this->cementos->users->first());
    $this->getJson("/api/v1/supplier/purchase-orders/{$id}")->assertJsonPath('data.next_supplier_status', 'delivered');
    $this->postJson("/api/v1/supplier/purchase-orders/{$id}/status", ['status' => 'delivered', 'note' => 'Van los 3 sacos'])->assertOk()->assertJsonPath('data.status', 'delivered');
});

it('spec 072 · CA-2 correcting a delivered open order moves it back to in progress', function () {
    $id = deliveredByCementos();
    receive($id, [100, 10])->assertOk();
    $first = actingInCompany($this->buyer, $this->company)->getJson("/api/v1/purchase-orders/{$id}")->json('data.items.0.id');
    PurchaseOrder::query()->whereKey($id)->update(['status' => 'delivered']); // Abierta y recibida por completo (058 · CA-7).

    actingInCompany($this->buyer, $this->company)->postJson("/api/v1/purchase-orders/{$id}/reopen", ['reason' => 'Faltaron 2', 'items' => [['purchase_order_item_id' => $first, 'quantity' => 2]]])
        ->assertOk()->assertJsonPath('data.status', 'in_progress');
});


it('spec 076 · CA-3 refuses fractions of countable units when receiving or reopening', function () {
    $id = directOrder()->json('data.id');
    $items = actingInCompany($this->buyer, $this->company)->getJson("/api/v1/purchase-orders/{$id}")->json('data.items');
    $countable = collect($items)->first(fn ($i) => $i['unit'] !== 'kg' && $i['unit'] !== 'metro');
    deliver($id);
    actingInCompany($this->buyer, $this->company)->postJson("/api/v1/purchase-orders/{$id}/receipts", [
        'items' => [['purchase_order_item_id' => $countable['id'], 'quantity' => 4.2]],
    ])->assertUnprocessable()->assertJsonValidationErrors('items.0.quantity');

    actingInCompany($this->buyer, $this->company)->postJson("/api/v1/purchase-orders/{$id}/receipts", [
        'items' => collect($items)->map(fn ($i) => ['purchase_order_item_id' => $i['id'], 'quantity' => (float) $i['quantity']])->all(),
    ])->assertOk();
    actingInCompany($this->buyer, $this->company)->postJson("/api/v1/purchase-orders/{$id}/reopen", [
        'reason' => 'Llegó mal', 'items' => [['purchase_order_item_id' => $countable['id'], 'quantity' => 4.2]],
    ])->assertUnprocessable()->assertJsonValidationErrors(['items.0.quantity' => "{$countable['description']} se cuenta por {$countable['unit']}: escribe un número entero."]);
});
