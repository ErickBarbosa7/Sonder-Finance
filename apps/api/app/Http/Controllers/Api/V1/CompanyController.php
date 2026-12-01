<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Http\Requests\Companies\UpdateCompanyRequest;
use App\Http\Resources\CompanyResource;
use App\Support\Tenancy\CurrentCompany;

class CompanyController extends Controller
{
    public function __construct(private CurrentCompany $current) {}

    public function show(): CompanyResource
    {
        return new CompanyResource($this->current->require());
    }

    public function update(UpdateCompanyRequest $request): CompanyResource
    {
        $company = $this->current->require();
        $company->update($request->validated());

        return new CompanyResource($company);
    }
}
