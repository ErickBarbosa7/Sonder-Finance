<?php

// Spec 028 · CA-1 y RN-1: la empresa decide si aparece ante los proveedores.

use App\Domain\Companies\Models\Company;
use App\Models\User;

beforeEach(function () {
    $this->company = Company::factory()->create(['name' => 'Hotel']);
    $this->admin = User::factory()->memberOf($this->company, ['admin'])->create();
    $this->buyer = User::factory()->memberOf($this->company, ['buyer'])->create();
});

function companyForm(array $extra = []): array
{
    return ['name' => 'Hotel', ...$extra];
}

it('is hidden from suppliers by default (CA-1)', function () {
    actingInCompany($this->admin, $this->company)->getJson('/api/v1/company')
        ->assertOk()->assertJsonPath('data.directory_visible', false)->assertJsonPath('data.directory_categories', []);
});

it('lets an admin publish the company once it says what it buys (CA-1)', function () {
    actingInCompany($this->admin, $this->company)->putJson('/api/v1/company', companyForm([
        'city' => 'León', 'directory_visible' => true, 'directory_description' => 'Compramos blancos y limpieza para el hotel.',
        'directory_categories' => ['cleaning', 'furniture'],
    ]))->assertOk()->assertJsonPath('data.directory_visible', true)->assertJsonPath('data.city', 'León')
        ->assertJsonPath('data.directory_categories', ['cleaning', 'furniture']);
});

it('refuses to publish without categories or description (CA-1)', function () {
    actingInCompany($this->admin, $this->company)->putJson('/api/v1/company', companyForm(['directory_visible' => true]))
        ->assertUnprocessable()->assertJsonValidationErrors(['directory_categories', 'directory_description']);
    expect($this->company->fresh()->directory_visible)->toBeFalse();
});

it('accepts a category of its own and cleans it up (030)', function () {
    actingInCompany($this->admin, $this->company)->putJson('/api/v1/company', companyForm([
        'directory_visible' => true, 'directory_description' => 'Compramos uniformes.',
        'directory_categories' => ['  Uniformes   industriales ', 'uniformes industriales', 'Limpieza', 'cleaning'],
    ]))->assertOk()->assertJsonPath('data.directory_categories', ['Uniformes industriales', 'cleaning']);
});

it('rejects empty, too long or odd categories of its own (030)', function () {
    $put = fn (array $cats) => actingInCompany($this->admin, $this->company)->putJson('/api/v1/company', companyForm([
        'directory_visible' => true, 'directory_description' => 'x', 'directory_categories' => $cats,
    ]));
    $put([str_repeat('a', 41)])->assertUnprocessable()->assertJsonValidationErrors(['directory_categories.0']);
    $put(['<script>alert(1)</script>'])->assertUnprocessable()->assertJsonValidationErrors(['directory_categories.0']);
    $put(['a'])->assertUnprocessable()->assertJsonValidationErrors(['directory_categories.0']);
    $put([['no' => 'texto']])->assertUnprocessable();
});

it('only an admin can change visibility (RN-1)', function () {
    actingInCompany($this->buyer, $this->company)->putJson('/api/v1/company', companyForm([
        'directory_visible' => true, 'directory_description' => 'x', 'directory_categories' => ['office'],
    ]))->assertForbidden();
});
