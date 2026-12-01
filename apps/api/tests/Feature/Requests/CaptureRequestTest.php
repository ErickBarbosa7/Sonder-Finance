<?php

// Spec 015 · Solicitud creada desde Business

use App\Domain\Companies\Models\Company;
use App\Models\User;
use Illuminate\Testing\TestResponse;

beforeEach(function () {
    $this->company = Company::factory()->create();
    $this->admin = User::factory()->memberOf($this->company, ['admin'])->create(['name' => 'Ana Admin']);
    $this->buyer = User::factory()->memberOf($this->company, ['buyer'])->create(['name' => 'Laura Compras']);
    $this->employee = User::factory()->memberOf($this->company, ['requester'])->create(['name' => 'Juan Pérez']);
});

function capture(User $as, array $extra = []): TestResponse
{
    return actingInCompany($as, test()->company)->postJson('/api/v1/purchase-requests', [
        'title' => 'Sillas para sala de juntas', 'priority' => 'normal', 'needed_by' => now()->addDays(5)->toDateString(),
        'items' => [['description' => 'Silla ejecutiva', 'quantity' => 10, 'unit' => 'pieza', 'estimated_unit_price' => 1500]],
        ...$extra,
    ]);
}

it('lets a buyer capture on behalf of an employee (CA-1, CA-3, CA-6)', function () {
    $res = capture($this->buyer, ['requester_id' => $this->employee->id])->assertCreated()
        ->assertJsonPath('data.status', 'pending')
        ->assertJsonPath('data.requester.name', 'Juan Pérez')
        ->assertJsonPath('data.created_by.name', 'Laura Compras')
        ->assertJsonPath('data.timeline.0.comment', 'Capturada por Laura Compras a nombre de Juan Pérez.');

    expect($res->json('data.folio'))->toStartWith('SOL-');
    actingInCompany($this->employee, $this->company)->getJson('/api/v1/purchase-requests/'.$res->json('data.id'))->assertOk();
    expect($this->admin->notifications()->where('type', 'request_submitted')->count())->toBe(1)
        ->and($this->buyer->notifications()->count())->toBe(0);
});

it('accepts a free-text requester (CA-2)', function () {
    capture($this->buyer, ['requester_name' => 'Gerente de cocina, por teléfono'])->assertCreated()
        ->assertJsonPath('data.requester.name', 'Gerente de cocina, por teléfono')
        ->assertJsonPath('data.created_by.name', 'Laura Compras');
});

it('only lets an admin decide what a buyer captured (CA-4)', function () {
    $id = capture($this->buyer, ['requester_name' => 'Cocina'])->json('data.id');

    actingInCompany($this->buyer, $this->company)->postJson("/api/v1/purchase-requests/{$id}/approve")->assertForbidden();
    actingInCompany($this->admin, $this->company)->postJson("/api/v1/purchase-requests/{$id}/approve")
        ->assertOk()->assertJsonPath('data.status', 'approved');
});

it('requires another admin when an admin captures, unless they are the only one (CA-5)', function () {
    $id = capture($this->admin, ['requester_id' => $this->employee->id])->json('data.id');
    actingInCompany($this->admin, $this->company)->postJson("/api/v1/purchase-requests/{$id}/approve")
        ->assertOk()
        ->assertJsonPath('data.timeline.1.comment', 'Aprobada por el mismo admin que la capturó (único administrador).');

    $second = User::factory()->memberOf($this->company, ['admin'])->create();
    $id2 = capture($this->admin, ['requester_name' => 'Recepción'])->json('data.id');
    actingInCompany($this->admin, $this->company)->postJson("/api/v1/purchase-requests/{$id2}/approve")->assertForbidden();
    actingInCompany($second, $this->company)->postJson("/api/v1/purchase-requests/{$id2}/approve")->assertOk();
});

it('forbids requesters from capturing for someone else (CA-7)', function () {
    capture($this->employee, ['requester_id' => $this->buyer->id])->assertForbidden();
    capture($this->employee, ['requester_name' => 'Otra persona'])->assertForbidden();
    capture($this->employee)->assertCreated()->assertJsonPath('data.created_by', null);
});

it('validates like spec 002 (CA-8)', function () {
    capture($this->buyer, ['items' => []])->assertUnprocessable()->assertJsonValidationErrors('items');
    capture($this->buyer, ['needed_by' => now()->subDay()->toDateString()])->assertUnprocessable()->assertJsonValidationErrors('needed_by');
    capture($this->buyer, ['requester_id' => $this->employee->id, 'requester_name' => 'X'])->assertUnprocessable();
});
