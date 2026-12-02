<?php

// Spec 024 · Clientes del proveedor

use App\Domain\Companies\Models\Company;
use App\Domain\Suppliers\Models\CompanySupplier;
use App\Domain\Suppliers\Models\Supplier;
use App\Models\User;
use Illuminate\Support\Facades\Notification;
use Laravel\Sanctum\Sanctum;

beforeEach(function () {
    Notification::fake();
    $this->hotel = Company::factory()->create(['name' => 'Hotel Bajío', 'city' => 'León']);
    $this->other = Company::factory()->create(['name' => 'Otra empresa']);
    $this->admin = User::factory()->memberOf($this->hotel, ['admin'])->create();
    $this->buyer = User::factory()->memberOf($this->hotel, ['buyer'])->create();
    $this->a = Supplier::factory()->withUser(['email_verified_at' => now()])->create(['name' => 'Proveedor A']);
    $this->b = Supplier::factory()->withUser(['email_verified_at' => now()])->create(['name' => 'Proveedor B']);
    $this->hotel->suppliers()->attach([$this->a->id => ['status' => 'active', 'responded_at' => now()->subDays(40)], $this->b->id => ['status' => 'active']]);
});

function hotelRfq(string $title, array $suppliers): array
{
    $t = test();
    $pr = actingInCompany($t->buyer, $t->hotel)->postJson('/api/v1/purchase-requests', [
        'title' => $title, 'priority' => 'normal', 'needed_by' => now()->addDays(9)->toDateString(),
        'items' => [['description' => 'Cosa', 'quantity' => 10, 'unit' => 'pieza', 'estimated_unit_price' => 100]],
    ])->json('data');
    actingInCompany($t->admin, $t->hotel)->postJson("/api/v1/purchase-requests/{$pr['id']}/approve")->assertOk();
    $id = actingInCompany($t->buyer, $t->hotel)->postJson('/api/v1/rfqs', [
        'purchase_request_id' => $pr['id'], 'due_at' => now()->addDays(3)->toDateTimeString(), 'supplier_ids' => $suppliers,
    ])->assertCreated()->json('data.id');

    return ['id' => $id, 'item' => $pr['items'][0]['id'], 'pr' => $pr['id']];
}

function quoteFor(Supplier $s, array $rfq, float $price)
{
    Sanctum::actingAs($s->users->first());

    return test()->postJson("/api/v1/supplier/rfqs/{$rfq['id']}/quotation", [
        'tax_rate' => 16, 'delivery_days' => 3, 'payment_terms' => 'Contado', 'valid_until' => now()->addDays(10)->toDateString(),
        'items' => [['purchase_request_item_id' => $rfq['item'], 'unit_price' => $price]],
    ])->assertCreated()->json('data.id');
}

function asA()
{
    Sanctum::actingAs(test()->a->users->first());

    return test();
}

it('shows how the relationship is going with each client (CA-2)', function () {
    $won = hotelRfq('Ganada', [$this->a->id, $this->b->id]);
    $qa = quoteFor($this->a, $won, 80);
    quoteFor($this->b, $won, 120);
    actingInCompany($this->admin, $this->hotel)->postJson("/api/v1/rfqs/{$won['id']}/award", ['quotation_id' => $qa, 'reason' => 'Mejor precio'])->assertOk();
    hotelRfq('Sin responder', [$this->a->id]);
    actingInCompany($this->buyer, $this->hotel)->postJson('/api/v1/purchase-orders', [
        'purchase_request_id' => $won['pr'], 'supplier_id' => $this->a->id, 'tax_rate' => 16, 'payment_terms' => 'Contado',
        'items' => [['purchase_request_item_id' => $won['item'], 'unit_price' => 80]],
    ])->assertCreated();

    $row = collect(asA()->getJson('/api/v1/supplier/invitations')->assertOk()->json('data'))->firstWhere('company.name', 'Hotel Bajío');
    expect($row['stats'])->toBe(['rfqs_received' => 2, 'quotations_won' => 1, 'orders_open' => 1])
        ->and($row['since'])->not->toBeNull()
        ->and(substr($row['since'], 0, 10))->toBe(now()->subDays(40)->toDateString());
});

it('keeps the numbers per client and never counts other suppliers (CA-4)', function () {
    $r = hotelRfq('Solo B', [$this->b->id]);
    quoteFor($this->b, $r, 90);
    $otherBuyer = User::factory()->memberOf($this->other, ['buyer'])->create();
    $this->other->suppliers()->attach($this->a->id, ['status' => 'active']);

    $rows = collect(asA()->getJson('/api/v1/supplier/invitations')->json('data'));
    expect($rows->firstWhere('company.name', 'Hotel Bajío')['stats'])->toBe(['rfqs_received' => 0, 'quotations_won' => 0, 'orders_open' => 0])
        ->and($rows->firstWhere('company.name', 'Otra empresa')['stats']['rfqs_received'])->toBe(0);
    expect($otherBuyer)->not->toBeNull();
});

it('lists the quotation requests and orders with a client and links each one (CA-3)', function () {
    $r = hotelRfq('Toallas para habitaciones', [$this->a->id]);
    quoteFor($this->a, $r, 85);
    actingInCompany($this->buyer, $this->hotel)->postJson('/api/v1/purchase-orders', [
        'purchase_request_id' => $r['pr'], 'supplier_id' => $this->a->id, 'tax_rate' => 16, 'payment_terms' => 'Contado',
        'items' => [['purchase_request_item_id' => $r['item'], 'unit_price' => 85]],
    ])->assertCreated();

    $data = asA()->getJson("/api/v1/supplier/clients/{$this->hotel->id}")->assertOk()->json('data');
    expect($data['company']['name'])->toBe('Hotel Bajío')->and($data['company']['city'])->toBe('León')
        ->and($data['rfqs'])->toHaveCount(1)->and($data['rfqs'][0]['id'])->toBe($r['id'])
        ->and($data['rfqs'][0]['title'])->toBe('Toallas para habitaciones')->and($data['rfqs'][0]['quotation']['total'])->toBe('986.00')
        ->and($data['orders'])->toHaveCount(1)->and($data['orders'][0]['title'])->toBe('Toallas para habitaciones')
        ->and($data['stats']['orders_open'])->toBe(1);
});

it('never shows a client the data of another supplier or of a company without a link (CA-4)', function () {
    $mine = hotelRfq('Para A', [$this->a->id]);
    $theirs = hotelRfq('Para B', [$this->b->id]);
    quoteFor($this->b, $theirs, 70);

    $json = asA()->getJson("/api/v1/supplier/clients/{$this->hotel->id}")->assertOk()->getContent();
    expect($json)->toContain('Para A')->not->toContain('Para B')->not->toContain('70.00');
    asA()->getJson("/api/v1/supplier/clients/{$this->other->id}")->assertNotFound();
    expect($mine['id'])->not->toBe($theirs['id']);
});

it('keeps former clients reachable and out of the active list (CA-1)', function () {
    $this->other->suppliers()->attach($this->a->id, ['status' => 'removed', 'removed_at' => now()]);
    $rows = collect(asA()->getJson('/api/v1/supplier/invitations')->json('data'));
    expect($rows->pluck('status', 'company.name')->all())->toMatchArray(['Hotel Bajío' => 'active', 'Otra empresa' => 'removed']);
    asA()->getJson("/api/v1/supplier/clients/{$this->other->id}")->assertOk()->assertJsonPath('data.link_status', 'removed');
});

it('lists as a client a company that accepted the supplier request, and hides what is only requested (CA-1)', function () {
    $visible = Company::factory()->create(['name' => 'Aceptó mi solicitud']);
    $pending = Company::factory()->create(['name' => 'Aún pendiente']);
    $visible->suppliers()->attach($this->a->id, ['status' => 'active', 'initiated_by' => 'supplier']);
    $pending->suppliers()->attach($this->a->id, ['status' => 'requested', 'initiated_by' => 'supplier']);

    $names = collect(asA()->getJson('/api/v1/supplier/invitations')->json('data'))->pluck('company.name')->all();
    expect($names)->toContain('Aceptó mi solicitud')->not->toContain('Aún pendiente');
    asA()->getJson("/api/v1/supplier/clients/{$pending->id}")->assertNotFound();
});
