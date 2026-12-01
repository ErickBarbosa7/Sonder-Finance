<?php

// Spec 020 · Inicio del proveedor

use App\Domain\Companies\Models\Company;
use App\Domain\Suppliers\Models\Supplier;
use App\Models\User;
use Illuminate\Support\Facades\Notification;
use Laravel\Sanctum\Sanctum;

beforeEach(function () {
    Notification::fake();
    $this->company = Company::factory()->create(['name' => 'Hotel']);
    $this->admin = User::factory()->memberOf($this->company, ['admin'])->create();
    $this->buyer = User::factory()->memberOf($this->company, ['buyer'])->create();
    $this->a = Supplier::factory()->withUser(['email_verified_at' => now()])->create(['name' => 'Proveedor A', 'address' => null, 'description' => null]);
    $this->b = Supplier::factory()->withUser(['email_verified_at' => now()])->create(['name' => 'Proveedor B']);
    $this->company->suppliers()->attach([$this->a->id => ['status' => 'active'], $this->b->id => ['status' => 'active']]);
});

function approvedRequest(string $title): array
{
    $t = test();
    $pr = actingInCompany($t->buyer, $t->company)->postJson('/api/v1/purchase-requests', [
        'title' => $title, 'priority' => 'normal', 'needed_by' => now()->addDays(9)->toDateString(),
        'items' => [['description' => 'Cosa', 'quantity' => 10, 'unit' => 'pieza', 'estimated_unit_price' => 100]],
    ])->json('data');
    actingInCompany($t->admin, $t->company)->postJson("/api/v1/purchase-requests/{$pr['id']}/approve")->assertOk();

    return $pr;
}

function openRfq(string $title, string $due, array $suppliers): array
{
    $t = test();
    $pr = approvedRequest($title);
    $id = actingInCompany($t->buyer, $t->company)->postJson('/api/v1/rfqs', [
        'purchase_request_id' => $pr['id'], 'due_at' => $due, 'supplier_ids' => $suppliers,
    ])->assertCreated()->json('data.id');

    return ['id' => $id, 'item' => $pr['items'][0]['id']];
}

function supplierQuotes(Supplier $s, array $rfq, float $price = 100)
{
    Sanctum::actingAs($s->users->first());

    return test()->postJson("/api/v1/supplier/rfqs/{$rfq['id']}/quotation", [
        'tax_rate' => 16, 'delivery_days' => 3, 'payment_terms' => 'Contado', 'valid_until' => now()->addDays(10)->toDateString(),
        'items' => [['purchase_request_item_id' => $rfq['item'], 'unit_price' => $price]],
    ]);
}

function dashboardOf(Supplier $s): array
{
    Sanctum::actingAs($s->users->first());

    return test()->getJson('/api/v1/supplier/dashboard')->assertOk()->json('data');
}

it('counts what is left to quote and what closes within 48 hours (CA-1)', function () {
    openRfq('Cierra mañana', now()->addHours(20)->toIso8601String(), [$this->a->id]);
    openRfq('Cierra en una semana', now()->addDays(7)->toIso8601String(), [$this->a->id]);
    $done = openRfq('Ya cotizada', now()->addDays(2)->toIso8601String(), [$this->a->id]);
    supplierQuotes($this->a, $done)->assertCreated();

    $stats = dashboardOf($this->a)['stats'];
    expect($stats['to_quote'])->toBe(2)->and($stats['closing_48h'])->toBe(1);
});

it('computes quotes won in the last 90 days with the success rate (CA-1)', function () {
    expect(dashboardOf($this->a)['stats']['win_rate'])->toBeNull();

    $rfq = openRfq('Disputada', now()->addDays(3)->toIso8601String(), [$this->a->id, $this->b->id]);
    $qa = supplierQuotes($this->a, $rfq, 80)->assertCreated()->json('data.id');
    supplierQuotes($this->b, $rfq, 120)->assertCreated();
    actingInCompany($this->admin, $this->company)->postJson("/api/v1/rfqs/{$rfq['id']}/award", ['quotation_id' => $qa, 'reason' => 'Mejor precio'])->assertOk();

    expect(dashboardOf($this->a)['stats'])->toMatchArray(['won_90d' => 1, 'resolved_90d' => 1, 'win_rate' => 100])
        ->and(dashboardOf($this->b)['stats'])->toMatchArray(['won_90d' => 0, 'resolved_90d' => 1, 'win_rate' => 0]);
});

it('lists what needs attention in urgency order with the earliest deadline first (CA-2)', function () {
    $this->company->suppliers()->updateExistingPivot($this->a->id, ['status' => 'active']);
    $other = Company::factory()->create(['name' => 'Otra empresa']);
    $other->suppliers()->attach($this->a->id, ['status' => 'invited']);

    openRfq('Cierra tarde', now()->addDays(6)->toIso8601String(), [$this->a->id]);
    openRfq('Cierra pronto', now()->addDays(1)->toIso8601String(), [$this->a->id]);

    $attention = dashboardOf($this->a)['attention'];
    expect(collect($attention)->pluck('kind')->all())->toBe(['invitation', 'quote', 'quote'])
        ->and(collect($attention)->where('kind', 'quote')->pluck('title')->values()->all())->toBe(['Cierra pronto', 'Cierra tarde']);
});

it('asks to review a quotation that the client captured (CA-2)', function () {
    $rfq = openRfq('Por teléfono', now()->addDays(4)->toIso8601String(), [$this->a->id]);
    actingInCompany($this->buyer, $this->company)->post("/api/v1/rfqs/{$rfq['id']}/suppliers/{$this->a->id}/quotation", [
        'source' => 'phone', 'tax_rate' => 16, 'delivery_days' => 4, 'payment_terms' => 'Contado', 'valid_until' => now()->addDays(10)->toDateString(),
        'items' => [['purchase_request_item_id' => $rfq['item'], 'unit_price' => 90]],
    ], ['Accept' => 'application/json'])->assertCreated();

    $data = dashboardOf($this->a);
    expect(collect($data['attention'])->pluck('kind')->all())->toBe(['review'])->and($data['stats']['to_quote'])->toBe(0);
});

it('shows first steps that tick themselves off (CA-3)', function () {
    expect(dashboardOf($this->a)['setup'])->toBe(['profile' => false, 'categories' => true, 'first_invitation' => true, 'first_quotation' => false]);

    $this->a->update(['address' => 'Blvd. Central 100', 'description' => 'Venta de blancos']);
    $rfq = openRfq('Primera', now()->addDays(3)->toIso8601String(), [$this->a->id]);
    supplierQuotes($this->a, $rfq)->assertCreated();

    expect(dashboardOf($this->a)['setup'])->toBe(['profile' => true, 'categories' => true, 'first_invitation' => true, 'first_quotation' => true]);
});

it('never includes data from other suppliers (CA-4)', function () {
    $mine = openRfq('Solo para A', now()->addDays(2)->toIso8601String(), [$this->a->id]);
    $theirs = openRfq('Solo para B', now()->addDays(2)->toIso8601String(), [$this->b->id]);
    supplierQuotes($this->b, $theirs)->assertCreated();

    $data = dashboardOf($this->a);
    expect(json_encode($data))->toContain('Solo para A')->not->toContain('Solo para B')
        ->and($data['stats']['to_quote'])->toBe(1)
        ->and($data['setup']['first_quotation'])->toBeFalse()
        ->and(collect($data['attention'])->pluck('id')->all())->toBe([$mine['id']]);
});

it('counts open orders and asks to accept new ones (CA-1, CA-2)', function () {
    $pr = approvedRequest('Compra directa');
    actingInCompany($this->buyer, $this->company)->postJson('/api/v1/purchase-orders', [
        'purchase_request_id' => $pr['id'], 'supplier_id' => $this->a->id, 'tax_rate' => 16, 'payment_terms' => 'Contado',
        'items' => [['purchase_request_item_id' => $pr['items'][0]['id'], 'unit_price' => 100]],
    ])->assertCreated();

    $data = dashboardOf($this->a);
    expect($data['stats']['orders_to_deliver'])->toBe(1)
        ->and(collect($data['attention'])->pluck('kind')->all())->toBe(['order'])
        ->and(dashboardOf($this->b)['stats']['orders_to_deliver'])->toBe(0);
});
