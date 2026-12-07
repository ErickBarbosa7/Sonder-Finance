<?php

namespace App\Http\Controllers\Api\V1;

use App\Domain\Auth\Actions\AssignTemporaryPassword;
use App\Domain\Suppliers\Actions\InviteSupplier;
use App\Domain\Suppliers\Actions\RespondConnectionRequest;
use App\Domain\Suppliers\Actions\ManageCompanySupplier;
use App\Domain\Suppliers\Actions\OnboardSupplier;
use App\Http\Requests\Suppliers\OnboardSupplierRequest;
use App\Domain\Suppliers\Enums\LinkStatus;
use App\Domain\Suppliers\Enums\SupplierCategory;
use App\Domain\Suppliers\Models\CompanySupplier;
use App\Domain\Suppliers\Models\Supplier;
use App\Http\Controllers\Controller;
use App\Http\Resources\SupplierResource;
use App\Support\Tenancy\CurrentCompany;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;
use Illuminate\Validation\Rule;
use Illuminate\Validation\Rules\Password;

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
            ->where(fn ($q) => $q->where('has_portal', true)->orWhereHas('companies', fn ($c) => $c->where('companies.id', $companyId))) // 012 · RN-2
            ->with(['companies' => fn ($q) => $q->where('companies.id', $companyId)])
            ->when($request->input('search'), fn (Builder $q, string $s) => $q->where(fn ($w) => $w
                ->where('name', 'ilike', "%{$s}%")->orWhere('legal_name', 'ilike', "%{$s}%")->orWhere('city', 'ilike', "%{$s}%")
                ->orWhereRaw('categories::text ilike ?', ["%{$s}%"]))) // 030: también por categoría propia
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
            ->where('company_supplier.status', '!=', LinkStatus::Removed->value) // 016 · CA-3
            ->where('company_supplier.status', '!=', LinkStatus::Requested->value) // 028: las solicitudes tienen su propia lista
            ->when($request->input('status'), fn ($q, $s) => $q->where('company_supplier.status', $s))
            ->orderBy('name')
            ->get()
            ->map(fn (Supplier $s) => SupplierResource::publicView($s));

        return SupplierResource::collection($suppliers);
    }

    /** Spec 010 · CA-1: the company registers a supplier and invites it by email. */
    public function store(OnboardSupplierRequest $request, OnboardSupplier $onboard, AssignTemporaryPassword $assign): JsonResponse
    {
        /** @var array{contact_name: string, email: string, name: string, legal_name: string, rfc: string, phone?: string|null, city?: string|null, categories: list<string>} $data */
        /** @var array{no_access?: bool, contact_name: string, email?: string|null, name: string, legal_name: string, rfc: string, phone?: string|null, city?: string|null, categories: list<string>} $data */
        $data = $request->validated();
        $supplier = $onboard->handle($this->current->require(), $request->user(), $data);
        $delivered = $supplier->has_portal && ! empty($data['deliver_password']);
        $password = $delivered ? $assign->handle($request->user(), $supplier->users()->firstOrFail(), null) : null;

        return response()->json([
            'data' => new SupplierResource($supplier),
            'password' => $password, // spec 053 · CA-11: solo si se generó; se muestra una vez
            'message' => match (true) {
                ! $supplier->has_portal => "Agregamos a {$supplier->name}. Captura sus cotizaciones desde cada solicitud de cotización.",
                $delivered => "Agregamos a {$supplier->name}. Entrégale su contraseña temporal.",
                default => "Agregamos a {$supplier->name} y le enviamos la invitación a {$supplier->email}.",
            },
        ], 201);
    }

    /** Spec 053 · CA-1, CA-2, CA-7: la empresa da acceso al contacto pendiente de un proveedor que registró. */
    public function assignPassword(Request $request, Supplier $supplier, AssignTemporaryPassword $assign): JsonResponse
    {
        abort_unless($request->user()?->hasAnyRole(['admin', 'buyer']), 403);
        $data = $request->validate(['password' => ['nullable', 'string', Password::defaults()]]);
        abort_unless($supplier->onboarded_by_company_id === $this->current->require()->id && $supplier->pendingActivation(), 404);

        $password = $assign->handle($request->user(), $supplier->users()->firstOrFail(), $data['password'] ?? null);

        return response()->json(['password' => $password]);
    }

    /** Spec 016 · CA-1, CA-2. */
    public function update(OnboardSupplierRequest $request, Supplier $supplier, ManageCompanySupplier $manage): JsonResponse
    {
        /** @var array{name: string, legal_name: string, rfc: string, contact_name?: string|null, email?: string|null, phone?: string|null, city?: string|null, categories: list<string>} $data */
        $data = $request->validated();
        $supplier = $manage->update($this->current->require(), $supplier, $data);

        return response()->json(['data' => new SupplierResource($supplier), 'message' => "Guardamos los cambios de {$supplier->name}."]);
    }

    /** Spec 016 · CA-3, CA-4, CA-7. */
    public function destroy(Request $request, Supplier $supplier, ManageCompanySupplier $manage): JsonResponse
    {
        abort_unless($request->user()?->hasAnyRole(['admin', 'buyer']), 403);
        $name = $supplier->name;
        $deleted = $manage->remove($this->current->require(), $supplier, $request->user());

        return response()->json(['message' => $deleted
            ? "Eliminamos a {$name}: nunca activó su cuenta ni tenía historial."
            : "Quitamos a {$name} de tus proveedores. Su historial se conserva."]);
    }

    /** Spec 010 · CA-6. */
    public function resendInvite(Request $request, Supplier $supplier, OnboardSupplier $onboard): JsonResponse
    {
        abort_unless($request->user()?->hasAnyRole(['admin', 'buyer']), 403);
        $onboard->resend($this->current->require(), $supplier);

        return response()->json(['message' => "Reenviamos la invitación a {$supplier->email}."]);
    }

    public function invite(Request $request, Supplier $supplier, InviteSupplier $invite): JsonResponse
    {
        abort_unless($request->user()?->hasAnyRole(['admin', 'buyer']), 403);

        $invite->handle($this->current->require(), $supplier, $request->user());

        return response()->json(['message' => "Invitación enviada a {$supplier->name}."], 201);
    }

    /** Spec 028 · CA-4: solicitudes de proveedores que esperan respuesta. */
    public function requests(): JsonResponse
    {
        $links = CompanySupplier::with('supplier')->where('company_id', $this->current->require()->id)
            ->where('status', LinkStatus::Requested->value)->orderBy('invited_at')->get();

        return response()->json(['data' => $links->map(fn (CompanySupplier $l) => [
            'id' => $l->id,
            'message' => $l->request_message,
            'sent_at' => $l->invited_at?->toIso8601String(),
            'supplier' => [
                'id' => $l->supplier->id, 'name' => $l->supplier->name, 'city' => $l->supplier->city, 'description' => $l->supplier->description,
                'categories' => collect($l->supplier->categories)->map(fn (string $c) => ['value' => $c, 'label' => SupplierCategory::tryFrom($c)?->label() ?? $c])->all(),
            ],
        ])->values()]);
    }

    /** CA-5, CA-6: admin y comprador responden. */
    public function respond(Request $request, int $link, string $decision, RespondConnectionRequest $respond): JsonResponse
    {
        abort_unless($request->user()?->hasAnyRole(['admin', 'buyer']), 403);
        $company = $this->current->require();
        $model = $decision === 'accept' ? $respond->accept($company, $link) : $respond->reject($company, $link);

        return response()->json([
            'data' => ['id' => $model->id, 'status' => $model->status->value],
            'message' => $decision === 'accept' ? "{$model->supplier->name} ya es tu proveedor." : 'Rechazamos la solicitud.',
        ]);
    }
}
