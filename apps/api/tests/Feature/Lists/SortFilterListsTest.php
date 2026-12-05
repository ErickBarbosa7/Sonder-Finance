<?php

// Spec 044 · Ordenar y filtrar listas

use App\Domain\Companies\Models\Company;
use App\Domain\Requests\Models\PurchaseRequest;
use App\Models\User;

beforeEach(function () {
    $this->company = Company::factory()->create();
    $this->buyer = User::factory()->memberOf($this->company, ['admin', 'buyer'])->create();
});

function makeRequest(User $as, Company $company, string $title, float $price, string $createdAt): int
{
    $id = actingInCompany($as, $company)->postJson('/api/v1/purchase-requests', [
        'title' => $title, 'priority' => 'normal', 'needed_by' => now()->addDays(5)->toDateString(),
        'items' => [['description' => 'Artículo', 'quantity' => 1, 'unit' => 'pieza', 'estimated_unit_price' => $price]],
    ])->assertCreated()->json('data.id');
    PurchaseRequest::withoutGlobalScopes()->whereKey($id)->update(['created_at' => $createdAt]);

    return $id;
}

function titles(string $query): array
{
    return collect(actingInCompany(test()->buyer, test()->company)->getJson('/api/v1/purchase-requests'.$query)
        ->assertOk()->json('data'))->pluck('title')->all();
}

beforeEach(function () {
    makeRequest($this->buyer, $this->company, 'Zapatos', 100, '2026-11-01 10:00:00');
    makeRequest($this->buyer, $this->company, 'Árboles', 900, '2026-11-15 10:00:00');
    makeRequest($this->buyer, $this->company, 'Ñandú', 500, '2026-12-01 10:00:00');
});

it('sorts by date, name with Spanish collation and amount (CA-1, RN-1, RN-3)', function () {
    expect(titles(''))->toBe(['Ñandú', 'Árboles', 'Zapatos'])
        ->and(titles('?sort=oldest'))->toBe(['Zapatos', 'Árboles', 'Ñandú'])
        ->and(titles('?sort=name_asc'))->toBe(['Árboles', 'Ñandú', 'Zapatos'])
        ->and(titles('?sort=name_desc'))->toBe(['Zapatos', 'Ñandú', 'Árboles'])
        ->and(titles('?sort=amount_desc'))->toBe(['Árboles', 'Ñandú', 'Zapatos'])
        ->and(titles('?sort=amount_asc'))->toBe(['Zapatos', 'Ñandú', 'Árboles']);
});

it('filters by an inclusive date range (CA-2)', function () {
    expect(titles('?from=2026-11-15&to=2026-12-01'))->toBe(['Ñandú', 'Árboles'])
        ->and(titles('?to=2026-11-01'))->toBe(['Zapatos']);
});

it('rejects invalid sort and ranges', function () {
    $api = actingInCompany($this->buyer, $this->company);
    $api->getJson('/api/v1/purchase-requests?sort=drop')->assertUnprocessable();
    $api->getJson('/api/v1/purchase-requests?from=2026-12-02&to=2026-12-01')->assertUnprocessable();
    $api->getJson('/api/v1/rfqs?sort=bad')->assertUnprocessable();
});

it('keeps the company scope while sorting (RN-2)', function () {
    $other = Company::factory()->create();
    $stranger = User::factory()->memberOf($other, ['admin', 'buyer'])->create();
    makeRequest($stranger, $other, 'Ajeno', 1, '2026-11-20 10:00:00');

    expect(titles('?sort=name_asc'))->not->toContain('Ajeno');
});

it('accepts sort and range on rfqs and orders', function () {
    $api = actingInCompany($this->buyer, $this->company);
    foreach (['rfqs', 'purchase-orders'] as $list) {
        foreach (['recent', 'oldest', 'name_asc', 'name_desc', 'amount_desc'] as $sort) {
            $api->getJson("/api/v1/{$list}?sort={$sort}&from=2026-11-01&to=2026-12-31")->assertOk();
        }
    }
});
