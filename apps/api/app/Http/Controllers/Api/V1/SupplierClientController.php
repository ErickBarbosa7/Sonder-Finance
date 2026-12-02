<?php

namespace App\Http\Controllers\Api\V1;

use App\Domain\Suppliers\Actions\BuildSupplierClients;
use App\Http\Controllers\Controller;
use App\Support\Tenancy\CurrentSupplier;
use Illuminate\Http\JsonResponse;

/** Spec 024 · CA-3: detalle de la relación con un cliente. */
class SupplierClientController extends Controller
{
    public function __construct(private CurrentSupplier $current) {}

    public function show(int $company, BuildSupplierClients $clients): JsonResponse
    {
        return response()->json(['data' => $clients->detail($this->current->require(), $company)]);
    }
}
