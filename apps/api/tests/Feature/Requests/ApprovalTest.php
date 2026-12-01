<?php

// Spec 003 · Aprobaciones

use App\Domain\Companies\Models\Company;
use App\Models\User;

beforeEach(function () {
    $this->company = Company::factory()->create();
    $this->employee = User::factory()->memberOf($this->company, ['requester'])->create();
    $this->approver = User::factory()->memberOf($this->company, ['approver'])->create(['name' => 'Roberto Salas']);
    $this->id = actingInCompany($this->employee, $this->company)->postJson('/api/v1/purchase-requests', [
        'title' => 'Cemento', 'priority' => 'normal', 'needed_by' => now()->addDay()->toDateString(),
        'items' => [['description' => 'Cemento', 'quantity' => 10, 'unit' => 'saco', 'estimated_unit_price' => 200]],
    ])->json('data.id');
});

it('approver approves and history records it (CA-1)', function () {
    actingInCompany($this->approver, $this->company)->postJson("/api/v1/purchase-requests/{$this->id}/approve")
        ->assertOk()
        ->assertJsonPath('data.status', 'approved')
        ->assertJsonPath('data.timeline.1.status', 'approved')
        ->assertJsonPath('data.timeline.1.by', 'Roberto Salas');
});

it('requires reason to reject and shows it to requester (CA-2)', function () {
    actingInCompany($this->approver, $this->company)->postJson("/api/v1/purchase-requests/{$this->id}/reject")
        ->assertUnprocessable()->assertJsonPath('errors.comment.0', 'Escribe el motivo del rechazo.');

    actingInCompany($this->approver, $this->company)->postJson("/api/v1/purchase-requests/{$this->id}/reject", ['comment' => 'Ya hay en almacén'])
        ->assertOk()->assertJsonPath('data.status', 'rejected');

    actingInCompany($this->employee, $this->company)->getJson("/api/v1/purchase-requests/{$this->id}")
        ->assertJsonPath('data.timeline.1.comment', 'Ya hay en almacén');
});

it('forbids self approval and requester role (CA-3)', function () {
    actingInCompany($this->employee, $this->company)->postJson("/api/v1/purchase-requests/{$this->id}/approve")->assertForbidden();

    $self = User::factory()->memberOf($this->company, ['approver', 'requester'])->create();
    $own = actingInCompany($self, $this->company)->postJson('/api/v1/purchase-requests', [
        'title' => 'Mío', 'priority' => 'low', 'needed_by' => now()->toDateString(),
        'items' => [['description' => 'X', 'quantity' => 1, 'unit' => 'pieza']],
    ])->json('data.id');

    actingInCompany($self, $this->company)->postJson("/api/v1/purchase-requests/{$own}/approve")->assertForbidden();
    actingInCompany($self, $this->company)->getJson("/api/v1/purchase-requests/{$own}")->assertJsonPath('data.can.decide', false);
});

it('returns 409 on invalid transition (CA-4)', function () {
    actingInCompany($this->approver, $this->company)->postJson("/api/v1/purchase-requests/{$this->id}/approve")->assertOk();

    actingInCompany($this->approver, $this->company)->postJson("/api/v1/purchase-requests/{$this->id}/reject", ['comment' => 'tarde'])
        ->assertStatus(409)
        ->assertJsonPath('message', 'No se puede pasar de “Aprobada” a “Rechazada”.');
});

it('dashboard shows pending count and attention list (CA-5)', function () {
    actingInCompany($this->approver, $this->company)->getJson('/api/v1/dashboard')
        ->assertOk()
        ->assertJsonPath('data.requests.pending', 1)
        ->assertJsonPath('data.requests.pending_amount', '2000.00')
        ->assertJsonCount(1, 'data.attention')
        ->assertJsonPath('data.attention.0.can.decide', true);

    actingInCompany($this->employee, $this->company)->getJson('/api/v1/dashboard')
        ->assertJsonCount(0, 'data.attention');
});
