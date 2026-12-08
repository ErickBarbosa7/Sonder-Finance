<?php

// Spec 002 · Solicitudes de compra

use App\Domain\Companies\Models\Company;
use App\Domain\Companies\Models\Department;
use App\Domain\Requests\Models\PurchaseRequest;
use App\Models\User;

beforeEach(function () {
    $this->company = Company::factory()->create();
    $this->dep = Department::withoutGlobalScopes()->forceCreate(['company_id' => $this->company->id, 'name' => 'Obra']);
    $this->employee = User::factory()->memberOf($this->company, ['requester'], $this->dep->id)->create();
    $this->payload = [
        'title' => 'Cemento para losa',
        'priority' => 'high',
        'needed_by' => now()->addDays(5)->toDateString(),
        'items' => [
            ['description' => 'Cemento gris 50kg', 'quantity' => 100, 'unit' => 'saco', 'estimated_unit_price' => 220],
            ['description' => 'Varilla 3/8', 'quantity' => 20, 'unit' => 'pieza'],
        ],
    ];
});

it('creates a request with sequential folio, department and total (CA-1)', function () {
    $res = actingInCompany($this->employee, $this->company)->postJson('/api/v1/purchase-requests', $this->payload)
        ->assertCreated()
        ->assertJsonPath('data.folio', 'SOL-00001')
        ->assertJsonPath('data.status', 'pending')
        ->assertJsonPath('data.department.name', 'Obra')
        ->assertJsonPath('data.total_estimated', '22000.00')
        ->assertJsonCount(2, 'data.items')
        ->assertJsonPath('data.timeline.0.status', 'pending');

    actingInCompany($this->employee, $this->company)->postJson('/api/v1/purchase-requests', $this->payload)
        ->assertJsonPath('data.folio', 'SOL-00002');

    // Folio independiente por empresa.
    $other = Company::factory()->create();
    $u = User::factory()->memberOf($other, ['requester'])->create();
    actingInCompany($u, $other)->postJson('/api/v1/purchase-requests', $this->payload)
        ->assertJsonPath('data.folio', 'SOL-00001');
});

it('validates items, quantity and date (CA-2)', function () {
    actingInCompany($this->employee, $this->company)->postJson('/api/v1/purchase-requests', [...$this->payload, 'items' => []])
        ->assertUnprocessable()->assertJsonPath('errors.items.0', 'Agrega al menos un artículo.');

    $bad = $this->payload;
    $bad['items'][0]['quantity'] = 0;
    $bad['needed_by'] = now()->subDay()->toDateString();
    actingInCompany($this->employee, $this->company)->postJson('/api/v1/purchase-requests', $bad)
        ->assertUnprocessable()
        ->assertJsonValidationErrors([
            'items.0.quantity' => 'La cantidad debe ser mayor a 0.',
            'needed_by' => 'La fecha requerida no puede ser anterior a hoy.',
        ]);

    expect(PurchaseRequest::withoutGlobalScopes()->count())->toBe(0);
});

it('lists only own requests for requester role and filters by status (CA-3, CA-8)', function () {
    $colleague = User::factory()->memberOf($this->company, ['requester'])->create();
    actingInCompany($this->employee, $this->company)->postJson('/api/v1/purchase-requests', $this->payload);
    actingInCompany($colleague, $this->company)->postJson('/api/v1/purchase-requests', $this->payload);

    actingInCompany($this->employee, $this->company)->getJson('/api/v1/purchase-requests')
        ->assertOk()->assertJsonCount(1, 'data')->assertJsonPath('data.0.items_count', 2);

    actingInCompany($this->employee, $this->company)->getJson('/api/v1/purchase-requests?status=approved')
        ->assertOk()->assertJsonCount(0, 'data');

    $theirs = PurchaseRequest::withoutGlobalScopes()->where('requester_id', $colleague->id)->first();
    actingInCompany($this->employee, $this->company)->getJson("/api/v1/purchase-requests/{$theirs->id}")->assertForbidden();
});

it('shows detail with items and timeline (CA-4)', function () {
    $id = actingInCompany($this->employee, $this->company)->postJson('/api/v1/purchase-requests', $this->payload)->json('data.id');

    actingInCompany($this->employee, $this->company)->getJson("/api/v1/purchase-requests/{$id}")
        ->assertOk()
        ->assertJsonPath('data.items.0.description', 'Cemento gris 50kg')
        ->assertJsonPath('data.timeline.0.by', $this->employee->name)
        ->assertJsonPath('data.can.cancel', true)
        ->assertJsonPath('data.can.decide', false);
});

it('cancels own pending request (CA-5)', function () {
    $id = actingInCompany($this->employee, $this->company)->postJson('/api/v1/purchase-requests', $this->payload)->json('data.id');

    actingInCompany($this->employee, $this->company)->postJson("/api/v1/purchase-requests/{$id}/cancel")
        ->assertOk()->assertJsonPath('data.status', 'cancelled')->assertJsonCount(2, 'data.timeline');

    actingInCompany($this->employee, $this->company)->postJson("/api/v1/purchase-requests/{$id}/cancel")->assertForbidden();
});

it('buyer sees all requests and can search by folio (CA-6)', function () {
    $buyer = User::factory()->memberOf($this->company, ['buyer'])->create();
    actingInCompany($this->employee, $this->company)->postJson('/api/v1/purchase-requests', $this->payload);
    actingInCompany($this->employee, $this->company)->postJson('/api/v1/purchase-requests', [...$this->payload, 'title' => 'Pintura']);

    actingInCompany($buyer, $this->company)->getJson('/api/v1/purchase-requests')->assertJsonCount(2, 'data');
    actingInCompany($buyer, $this->company)->getJson('/api/v1/purchase-requests?search=pintura')->assertJsonCount(1, 'data');
    actingInCompany($buyer, $this->company)->getJson('/api/v1/purchase-requests?search=SOL-00001')->assertJsonCount(1, 'data');
});

it('returns 404 for requests of another company (CA-7)', function () {
    $id = actingInCompany($this->employee, $this->company)->postJson('/api/v1/purchase-requests', $this->payload)->json('data.id');
    $other = Company::factory()->create();
    $admin = User::factory()->memberOf($other, ['admin'])->create();

    actingInCompany($admin, $other)->getJson("/api/v1/purchase-requests/{$id}")->assertNotFound();
    actingInCompany($admin, $other)->postJson("/api/v1/purchase-requests/{$id}/approve")->assertNotFound();
    actingInCompany($admin, $other)->getJson('/api/v1/purchase-requests')->assertJsonCount(0, 'data');
});

it('spec 076 · CA-1 accepts only listed units and whole numbers for countable ones', function () {
    $payload = $this->payload;
    $payload['items'][1]['quantity'] = 4.2;
    actingInCompany($this->employee, $this->company)->postJson('/api/v1/purchase-requests', $payload)
        ->assertUnprocessable()->assertJsonValidationErrors(['items.1.quantity' => 'Varilla 3/8 se cuenta por pieza: escribe un número entero.']);

    $payload['items'][1] = ['description' => 'Varilla 3/8', 'quantity' => 4.25, 'unit' => 'tonelada'];
    actingInCompany($this->employee, $this->company)->postJson('/api/v1/purchase-requests', $payload)->assertCreated();

    $payload['items'][1]['unit'] = 'bulto';
    actingInCompany($this->employee, $this->company)->postJson('/api/v1/purchase-requests', $payload)
        ->assertUnprocessable()->assertJsonValidationErrors('items.1.unit');
});
