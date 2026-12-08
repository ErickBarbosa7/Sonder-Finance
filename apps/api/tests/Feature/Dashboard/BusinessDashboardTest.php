<?php

// Spec 077 · Inicio de Business completo

use App\Domain\Companies\Models\Company;
use App\Domain\Dashboard\Actions\BuildBusinessDashboard;
use App\Domain\Orders\Models\PurchaseOrder;
use App\Domain\Sourcing\Models\Quotation;
use App\Domain\Sourcing\Models\Rfq;
use App\Domain\Suppliers\Models\Supplier;
use App\Models\User;
use Illuminate\Support\Str;

/** Crea una solicitud aprobada directamente en la base para armar RFQ y órdenes. */
function dashRequest(Company $company, User $requester): int
{
    return actingInCompany($requester, $company)->postJson('/api/v1/purchase-requests', [
        'title' => 'Material '.Str::random(4), 'priority' => 'normal', 'needed_by' => now()->addDays(5)->toDateString(),
        'items' => [['description' => 'Cemento', 'quantity' => 1, 'unit' => 'saco', 'estimated_unit_price' => 100]],
    ])->json('data.id');
}

function dashRfq(Company $company, int $prId, User $by, string $status = 'open'): Rfq
{
    return Rfq::withoutGlobalScopes()->forceCreate([
        'company_id' => $company->id, 'purchase_request_id' => $prId, 'created_by' => $by->id,
        'folio' => 'RFQ-'.Str::random(6), 'due_at' => now()->addDays(3), 'status' => $status,
    ]);
}

function dashQuote(Rfq $rfq, Supplier $supplier, string $status = 'submitted'): void
{
    Quotation::forceCreate([
        'rfq_id' => $rfq->id, 'supplier_id' => $supplier->id, 'submitted_by' => $supplier->users->first()->id,
        'status' => $status, 'subtotal' => 100, 'tax_rate' => 16, 'tax' => 16, 'total' => 116,
        'delivery_days' => 3, 'payment_terms' => 'Contado', 'valid_until' => now()->addDays(10)->toDateString(),
    ]);
}

function dashOrder(Company $company, int $prId, Supplier $supplier, User $by, string $status, float $total, $createdAt = null): PurchaseOrder
{
    $o = PurchaseOrder::withoutGlobalScopes()->forceCreate([
        'company_id' => $company->id, 'purchase_request_id' => $prId, 'supplier_id' => $supplier->id, 'created_by' => $by->id,
        'folio' => 'OC-'.Str::random(6), 'status' => $status, 'subtotal' => $total, 'tax_rate' => 0, 'tax' => 0, 'total' => $total,
        'payment_terms' => 'Contado',
    ]);
    if ($createdAt) {
        $o->forceFill(['created_at' => $createdAt])->saveQuietly();
    }

    return $o;
}

beforeEach(function () {
    $this->company = Company::factory()->create();
    $this->admin = User::factory()->memberOf($this->company, ['admin'])->create();
    $this->buyer = User::factory()->memberOf($this->company, ['buyer'])->create();
    $this->requester = User::factory()->memberOf($this->company, ['requester'])->create();
    $this->supplier = Supplier::factory()->withUser()->create(['name' => 'Aceros']);
});

it('returns KPIs for open quotations, orders in progress and month spend (CA-1)', function () {
    dashRfq($this->company, dashRequest($this->company, $this->requester), $this->buyer);
    dashRfq($this->company, dashRequest($this->company, $this->requester), $this->buyer, 'awarded');

    foreach (['issued' => 100, 'in_progress' => 200, 'delivered' => 300, 'closed' => 400, 'declined' => 999, 'draft' => 999] as $status => $total) {
        dashOrder($this->company, dashRequest($this->company, $this->requester), $this->supplier, $this->buyer, $status, $total);
    }
    dashOrder($this->company, dashRequest($this->company, $this->requester), $this->supplier, $this->buyer, 'closed', 5000, now()->subMonthNoOverflow());

    actingInCompany($this->buyer, $this->company)->getJson('/api/v1/dashboard')->assertOk()
        ->assertJsonPath('data.sourcing.open', 1)
        ->assertJsonPath('data.orders.in_progress', 3)
        ->assertJsonPath('data.orders.month_spend', '1000.00');
});

it('lists open RFQs with submitted quotations to compare (CA-2)', function () {
    $ready = dashRfq($this->company, dashRequest($this->company, $this->requester), $this->buyer);
    dashQuote($ready, $this->supplier);
    dashQuote($ready, Supplier::factory()->withUser()->create());
    $empty = dashRfq($this->company, dashRequest($this->company, $this->requester), $this->buyer);
    dashQuote($empty, $this->supplier, 'withdrawn');

    actingInCompany($this->admin, $this->company)->getJson('/api/v1/dashboard')
        ->assertJsonCount(1, 'data.sourcing.to_compare')
        ->assertJsonPath('data.sourcing.to_compare.0.id', $ready->id)
        ->assertJsonPath('data.sourcing.to_compare.0.quotations', 2);
});

it('keeps pending approvals for admins (CA-3)', function () {
    dashRequest($this->company, $this->requester);

    actingInCompany($this->admin, $this->company)->getJson('/api/v1/dashboard')
        ->assertJsonCount(1, 'data.attention')->assertJsonPath('data.requests.pending', 1);
    actingInCompany($this->buyer, $this->company)->getJson('/api/v1/dashboard')->assertJsonCount(0, 'data.attention');
});

it('lists delivered orders waiting for reception (CA-4)', function () {
    $o = dashOrder($this->company, dashRequest($this->company, $this->requester), $this->supplier, $this->buyer, 'delivered', 300);
    dashOrder($this->company, dashRequest($this->company, $this->requester), $this->supplier, $this->buyer, 'issued', 100);

    actingInCompany($this->buyer, $this->company)->getJson('/api/v1/dashboard')
        ->assertJsonCount(1, 'data.orders.to_receive')
        ->assertJsonPath('data.orders.to_receive.0.id', $o->id)
        ->assertJsonPath('data.orders.to_receive.0.supplier', 'Aceros');
});

it('shows the latest notifications of the active company (CA-5)', function () {
    $other = Company::factory()->create();
    foreach (range(1, BuildBusinessDashboard::ACTIVITY_LIMIT + 2) as $i) {
        $this->buyer->notifications()->create(['id' => Str::uuid(), 'type' => 'test',
            'data' => ['app' => 'business', 'company_id' => $this->company->id, 'title' => "Aviso {$i}", 'path' => '/ordenes']]);
    }
    $this->buyer->notifications()->create(['id' => Str::uuid(), 'type' => 'test',
        'data' => ['app' => 'business', 'company_id' => $other->id, 'title' => 'Ajeno']]);

    $titles = collect(actingInCompany($this->buyer, $this->company)->getJson('/api/v1/dashboard')
        ->assertJsonCount(BuildBusinessDashboard::ACTIVITY_LIMIT, 'data.activity')->json('data.activity'))->pluck('title');
    expect($titles)->not->toContain('Ajeno');
});

it('never includes data from another company (CA-6)', function () {
    $other = Company::factory()->create();
    $otherBuyer = User::factory()->memberOf($other, ['buyer'])->create();
    $rfq = dashRfq($other, dashRequest($other, $otherBuyer), $otherBuyer);
    dashQuote($rfq, $this->supplier);
    dashOrder($other, dashRequest($other, $otherBuyer), $this->supplier, $otherBuyer, 'delivered', 700);

    actingInCompany($this->buyer, $this->company)->getJson('/api/v1/dashboard')
        ->assertJsonPath('data.sourcing.open', 0)
        ->assertJsonCount(0, 'data.sourcing.to_compare')
        ->assertJsonPath('data.orders.in_progress', 0)
        ->assertJsonPath('data.orders.month_spend', '0.00')
        ->assertJsonCount(0, 'data.orders.to_receive');
});

it('hides sourcing and orders from requesters (CA-7)', function () {
    actingInCompany($this->requester, $this->company)->getJson('/api/v1/dashboard')->assertOk()
        ->assertJsonPath('data.sourcing', null)
        ->assertJsonPath('data.orders', null)
        ->assertJsonPath('data.setup', null);
});
