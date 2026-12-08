<?php

namespace App\Http\Controllers\Api\V1;

use App\Domain\Companies\Models\Company;
use App\Domain\Suppliers\Actions\RequestConnection;
use App\Domain\Suppliers\Actions\RespondConnectionRequest;
use App\Domain\Suppliers\Enums\LinkStatus;
use App\Domain\Suppliers\Enums\SupplierCategory;
use App\Domain\Suppliers\Models\CompanySupplier;
use App\Http\Controllers\Controller;
use App\Support\Tenancy\CurrentSupplier;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

/** Spec 028: el proveedor descubre empresas y les pide conexión. */
class SupplierConnectionController extends Controller
{
    public function __construct(private CurrentSupplier $current) {}

    /** CA-2, RN-5: solo datos públicos de empresas visibles. */
    public function directory(Request $request): JsonResponse
    {
        $data = $request->validate(['search' => ['nullable', 'string', 'max:80'], 'category' => ['nullable', 'string']]);
        $supplier = $this->current->require();

        $links = CompanySupplier::where('supplier_id', $supplier->id)->get()->keyBy('company_id');
        $companies = Company::where('directory_visible', true)
            ->when($data['search'] ?? null, fn ($q, $s) => $q->where(fn ($w) => $w->where('name', 'ilike', "%{$s}%")->orWhere('city', 'ilike', "%{$s}%")->orWhereRaw('directory_categories::text ilike ?', ["%{$s}%"])))
            ->orderBy('name')->get()
            ->when($data['category'] ?? null, fn ($c, $cat) => $c->filter(fn (Company $co) => in_array($cat, $co->directory_categories ?? [], true)))
            ->values();

        return response()->json(['data' => $companies->map(fn (Company $c) => [
            'id' => $c->id,
            'name' => $c->name,
            'city' => $c->city,
            'description' => $c->directory_description,
            'categories' => collect($c->directory_categories ?? [])->map(fn ($v) => ['value' => $v, 'label' => SupplierCategory::tryFrom($v)?->label() ?? $v])->all(),
            'link_status' => $links->get($c->id)?->status->value,
            'retry_at' => RequestConnection::retryAt($links->get($c->id))?->toDateString(), // Spec 075.
        ])]);
    }

    /** CA-3. */
    public function request(Request $request, Company $company, RequestConnection $connect): JsonResponse
    {
        $data = $request->validate(['message' => ['nullable', 'string', 'max:300']], ['message.max' => 'El mensaje puede tener hasta 300 caracteres.']);
        $link = $connect->handle($this->current->require(), $company, $data['message'] ?? null);

        return response()->json(['data' => ['id' => $link->id, 'status' => $link->status->value], 'message' => "Enviamos tu solicitud a {$company->name}."], 201);
    }

    /** RN-2: retirar una solicitud pendiente. */
    public function cancel(int $link, RespondConnectionRequest $respond): JsonResponse
    {
        $respond->cancel($this->current->require()->id, $link);

        return response()->json(['message' => 'Retiramos tu solicitud.']);
    }

    /** CA-3: solicitudes que envié, con su resultado. */
    public function sent(): JsonResponse
    {
        $links = CompanySupplier::with('company')->where('supplier_id', $this->current->require()->id)
            ->where('initiated_by', 'supplier')->whereIn('status', [LinkStatus::Requested->value, LinkStatus::Active->value, LinkStatus::Rejected->value])
            ->latest('invited_at')->get();

        return response()->json(['data' => $links->map(fn (CompanySupplier $l) => [
            'id' => $l->id,
            'status' => match ($l->status) {
                LinkStatus::Requested => 'pending', LinkStatus::Active => 'accepted', default => 'rejected',
            },
            'message' => $l->request_message,
            'sent_at' => $l->invited_at?->toIso8601String(),
            'responded_at' => $l->responded_at?->toIso8601String(),
            'company' => ['id' => $l->company->id, 'name' => $l->company->name, 'city' => $l->company->city],
        ])->values()]);
    }
}
