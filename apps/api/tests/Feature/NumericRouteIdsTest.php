<?php

use App\Domain\Companies\Models\Company;
use App\Models\User;

it('answers 404, not 500, for a non-numeric id in the URL', function () {
    $company = Company::factory()->create();
    $admin = User::factory()->memberOf($company, ['admin'])->create();

    foreach (['/api/v1/purchase-requests/abc', '/api/v1/rfqs/undefined/comparison', '/api/v1/purchase-orders/x1', '/api/v1/suppliers/null'] as $url) {
        actingInCompany($admin, $company)->getJson($url)->assertNotFound();
    }
});
