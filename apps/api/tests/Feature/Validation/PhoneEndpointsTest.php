<?php

use App\Domain\Suppliers\Models\Supplier;
use App\Models\User;
use Laravel\Sanctum\Sanctum;

/** Spec 031 · CA-1, CA-3: the API rejects bad phones and names with 422. */
it('rejects a supplier team invite with a bad phone', function () {
    $user = User::factory()->supplier()->create();
    $supplier = Supplier::factory()->create();
    $supplier->users()->attach($user->id, ['is_active' => true]);
    Sanctum::actingAs($user);

    $this->postJson('/api/v1/supplier/team', ['name' => 'Ana Ruiz', 'email' => 'ana@prueba.test', 'phone' => '477-123'])
        ->assertStatus(422)->assertJsonValidationErrors('phone');

    $this->postJson('/api/v1/supplier/team', ['name' => 'Ana 99', 'email' => 'ana2@prueba.test', 'phone' => '4771234567'])
        ->assertStatus(422)->assertJsonValidationErrors('name');
});
