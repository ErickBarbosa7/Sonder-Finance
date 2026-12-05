<?php

// Spec 042 · CA-6, CA-7, CA-8

use App\Domain\Companies\Models\Company;
use App\Models\User;
use Laravel\Sanctum\Sanctum;

beforeEach(function () {
    $this->company = Company::factory()->create();
    $this->user = User::factory()->memberOf($this->company, ['admin'])->create();
});

it('requires authentication', function () {
    $this->getJson('/api/v1/me/visited-sections?panel=business')->assertUnauthorized();
    $this->postJson('/api/v1/me/visited-sections', ['panel' => 'business', 'path' => '/inicio'])->assertUnauthorized();
});

it('records a visit once and lists it for its panel only (CA-6, CA-7)', function () {
    Sanctum::actingAs($this->user);

    $this->postJson('/api/v1/me/visited-sections', ['panel' => 'business', 'path' => '/solicitudes'])->assertNoContent();
    $this->postJson('/api/v1/me/visited-sections', ['panel' => 'business', 'path' => '/solicitudes'])->assertNoContent();
    $this->postJson('/api/v1/me/visited-sections', ['panel' => 'suppliers', 'path' => '/rfqs'])->assertNoContent();

    $this->getJson('/api/v1/me/visited-sections?panel=business')
        ->assertOk()->assertExactJson(['data' => ['/solicitudes']]);
    $this->getJson('/api/v1/me/visited-sections?panel=suppliers')
        ->assertOk()->assertExactJson(['data' => ['/rfqs']]);
});

it('only returns visits of the authenticated user (CA-6)', function () {
    $other = User::factory()->memberOf($this->company, ['buyer'])->create();
    Sanctum::actingAs($other);
    $this->postJson('/api/v1/me/visited-sections', ['panel' => 'business', 'path' => '/ordenes'])->assertNoContent();

    Sanctum::actingAs($this->user);
    $this->getJson('/api/v1/me/visited-sections?panel=business')->assertOk()->assertExactJson(['data' => []]);
});

it('rejects unknown panels and paths outside the panel menu (CA-8)', function () {
    Sanctum::actingAs($this->user);

    $this->postJson('/api/v1/me/visited-sections', ['panel' => 'business', 'path' => '/rfqs'])
        ->assertUnprocessable()->assertJsonValidationErrors('path');
    $this->postJson('/api/v1/me/visited-sections', ['panel' => 'admin', 'path' => '/inicio'])
        ->assertUnprocessable()->assertJsonValidationErrors('panel');
    $this->getJson('/api/v1/me/visited-sections?panel=otro')
        ->assertUnprocessable()->assertJsonValidationErrors('panel');
});
