<?php

// Spec 030 · Categorías propias

use App\Domain\Companies\Models\Company;
use App\Domain\Suppliers\Models\Supplier;
use App\Domain\Suppliers\Support\Categories;
use App\Models\User;
use Laravel\Sanctum\Sanctum;

beforeEach(function () {
    $this->company = Company::factory()->create(['name' => 'Hotel', 'directory_visible' => true, 'directory_description' => 'x', 'directory_categories' => ['cleaning', 'Uniformes de gala']]);
    $this->buyer = User::factory()->memberOf($this->company, ['buyer'])->create();
    $this->supplier = Supplier::factory()->withUser(['email_verified_at' => now()])->create(['name' => 'Blancos', 'categories' => ['cleaning']]);
});

it('normalizes categories: trims, maps list names to their value and removes repeats (030)', function () {
    expect(Categories::normalize(['  Limpieza ', 'cleaning', 'Papelería y oficina', 'Uniformes  de gala', 'uniformes de gala', '']))
        ->toBe(['cleaning', 'office', 'Uniformes de gala']);
});

it('lets a supplier register with a category of its own (030)', function () {
    $this->postJson('/api/v1/supplier/register', [
        'user' => ['name' => 'Ana', 'email' => 'ana@uniformes.mx', 'password' => 'secreto123', 'password_confirmation' => 'secreto123'],
        'supplier' => ['name' => 'Uniformes del Bajío', 'legal_name' => 'Uniformes SA', 'rfc' => 'UBA150312AB1', 'email' => 'v@u.mx', 'phone' => '4771112233', 'categories' => ['Uniformes', 'office']],
    ])->assertCreated();
    expect(Supplier::where('rfc', 'UBA150312AB1')->first()->categories)->toBe(['Uniformes', 'office']);
});

it('shows a custom category as it was written and keeps the six-category limit (030)', function () {
    Sanctum::actingAs($this->supplier->users->first());
    $base = ['name' => 'Blancos', 'legal_name' => 'Blancos SA', 'rfc' => 'BDC160404TT1', 'email' => 'v@b.mx', 'phone' => '4731112233'];
    $this->putJson('/api/v1/supplier/profile', [...$base, 'categories' => ['cleaning', 'Cortinas a medida']])->assertOk()
        ->assertJsonPath('data.categories.1.label', 'Cortinas a medida')->assertJsonPath('data.categories.1.value', 'Cortinas a medida');
    $this->putJson('/api/v1/supplier/profile', [...$base, 'categories' => ['a1', 'b2', 'c3', 'd4', 'e5', 'f6', 'g7']])->assertUnprocessable()->assertJsonValidationErrors('categories');
});

it('finds suppliers by a custom category in the company directory search (030)', function () {
    $this->supplier->update(['categories' => ['cleaning', 'Cortinas a medida']]);
    actingInCompany($this->buyer, $this->company)->getJson('/api/v1/supplier-directory?search=cortinas')->assertOk()->assertJsonCount(1, 'data');
    actingInCompany($this->buyer, $this->company)->getJson('/api/v1/supplier-directory?search=zzzz')->assertJsonCount(0, 'data');
});

it('finds companies by a custom category in the supplier directory search (030)', function () {
    Sanctum::actingAs($this->supplier->users->first());
    $this->getJson('/api/v1/supplier/company-directory?search=gala')->assertOk()->assertJsonCount(1, 'data')
        ->assertJsonPath('data.0.categories.1.label', 'Uniformes de gala');
    $this->getJson('/api/v1/supplier/company-directory?category=Uniformes%20de%20gala')->assertJsonCount(1, 'data');
});
