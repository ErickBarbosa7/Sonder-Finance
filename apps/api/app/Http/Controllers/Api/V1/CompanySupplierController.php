<?php

namespace App\Http\Controllers\Api\V1;

use App\Domain\Suppliers\Actions\InviteSupplier;
use App\Domain\Suppliers\Enums\LinkStatus;
use App\Domain\Suppliers\Models\Supplier;
use App\Http\Controllers\Controller;
use App\Http\Resources\SupplierResource;
use App\Support\Tenancy\CurrentCompany;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;
use Illuminate\Validation\Rule;

/** Proveedores vistos desde una empresa (Business). */
class CompanySupplierController extends Controller
{
    public function __construct(private CurrentCompany $current) {}

    /** Directorio global con el estado del vínculo con la empresa activa (CA-3). */
    public function directory(Request $request): AnonymousResourceCollection
    {
        $request->validate(['search' => ['nullable', 'string', 'max:100'], 'category' => ['nullable', 'string', 'max:40']]);
        $companyId = $this->current->id();

        $suppliers = Supplier::query()
            ->with(['companies' => fn ($q) => $q->where('companies.id', $companyId)])
            ->when($request->input('search'), fn (Builder $q, string $s) => $q->where(fn ($w) => $w
                ->where('name', 'ilike', "%{$s}%")->orWhere('legal_name', 'ilike', "%{$s}%")->orWhere('city', 'ilike', "%{$s}%")))
            ->when($request->input('category'), fn (Builder $q, string $c) => $q->whereJsonContains('categories', $c))
            ->orderBy('name')
            ->paginate(24);

        $suppliers->getCollection()->transform(function (Supplier $s) {
            $company = $s->companies->first();
            if ($company) {
                $s->setRelation('link', $company->getRelation('link'));
            }

            return SupplierResource::publicView($s);
        });

        return SupplierResource::collection($suppliers);
    }

    /** Proveedores vinculados o invitados por la empresa. */
    public function index(Request $request): AnonymousResourceCollection
    {
        $request->validate(['status' => ['nullable', Rule::enum(LinkStatus::class)]]);

        $suppliers = $this->current->require()->suppliers()
            ->when($request->input('status'), fn ($q, $s) => $q->where('company_supplier.status', $s))
            ->orderBy('name')
            ->get()
            ->map(fn (Supplier $s) => SupplierResource::publicView($s));

        return SupplierResource::collection($suppliers);
    }

    public function invite(Request $request, Supplier $supplier, InviteSupplier $invite): JsonResponse
    {
        abort_unless($request->user()?->hasAnyRole(['owner', 'admin', 'buyer']), 403);

        $invite->handle($this->current->require(), $supplier, $request->user());

        return response()->json(['message' => "Invitación enviada a {$supplier->name}."], 201);
    }
}
