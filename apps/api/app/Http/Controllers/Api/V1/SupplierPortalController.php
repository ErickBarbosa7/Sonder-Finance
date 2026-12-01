<?php

namespace App\Http\Controllers\Api\V1;

use App\Domain\Suppliers\Actions\RegisterSupplier;
use App\Domain\Suppliers\Enums\LinkStatus;
use App\Domain\Suppliers\Enums\SupplierCategory;
use App\Domain\Suppliers\Models\CompanySupplier;
use App\Http\Controllers\Controller;
use App\Http\Requests\Suppliers\RegisterSupplierRequest;
use App\Http\Requests\Suppliers\UpdateSupplierProfileRequest;
use App\Http\Resources\MeResource;
use App\Http\Resources\SupplierResource;
use App\Support\Tenancy\CurrentSupplier;
use Illuminate\Http\JsonResponse;
use Illuminate\Support\Facades\DB;

/** Endpoints del portal Sonder Suppliers. */
class SupplierPortalController extends Controller
{
    public function categories(): JsonResponse
    {
        return response()->json(['data' => array_map(
            fn (SupplierCategory $c) => ['value' => $c->value, 'label' => $c->label()],
            SupplierCategory::cases(),
        )]);
    }

    public function register(RegisterSupplierRequest $request, RegisterSupplier $register): JsonResponse
    {
        $user = $register->handle([
            'user' => [
                'name' => $request->string('user.name')->toString(),
                'email' => $request->string('user.email')->lower()->toString(),
                'password' => $request->string('user.password')->toString(),
            ],
            'supplier' => (array) $request->validated('supplier'),
        ]);

        return response()->json([
            'token' => $user->createToken('suppliers')->plainTextToken,
            'user' => new MeResource($user),
        ], 201);
    }

    public function profile(CurrentSupplier $current): SupplierResource
    {
        return new SupplierResource($current->require());
    }

    public function updateProfile(UpdateSupplierProfileRequest $request, CurrentSupplier $current): SupplierResource
    {
        $supplier = $current->require();
        $supplier->update([...$request->validated(), 'rfc' => strtoupper($request->string('rfc')->toString())]);

        return new SupplierResource($supplier);
    }

    public function invitations(CurrentSupplier $current): JsonResponse
    {
        $links = CompanySupplier::with('company')
            ->where('supplier_id', $current->require()->id)
            ->orderByRaw("case status when 'invited' then 0 when 'active' then 1 else 2 end")
            ->latest('invited_at')
            ->get();

        return response()->json(['data' => $links->map(fn (CompanySupplier $l) => [
            'id' => $l->id,
            'status' => $l->status->value,
            'invited_at' => $l->invited_at?->toIso8601String(),
            'responded_at' => $l->responded_at?->toIso8601String(),
            'company' => ['id' => $l->company->id, 'name' => $l->company->name, 'city' => null],
        ])]);
    }

    public function respond(CurrentSupplier $current, int $link, string $decision): JsonResponse
    {
        $model = CompanySupplier::where('supplier_id', $current->require()->id)->findOrFail($link);
        abort_if($model->status !== LinkStatus::Invited, 409, 'Esta invitación ya fue respondida.');

        DB::transaction(function () use ($model, $decision) {
            $model->status = $decision === 'accept' ? LinkStatus::Active : LinkStatus::Rejected;
            $model->responded_at = now();
            $model->save();
        });

        return response()->json(['data' => ['id' => $model->id, 'status' => $model->status->value]]);
    }

    public function dashboard(CurrentSupplier $current): JsonResponse
    {
        $counts = CompanySupplier::where('supplier_id', $current->require()->id)
            ->selectRaw('status, count(*) as total')->groupBy('status')->pluck('total', 'status');

        return response()->json(['data' => [
            'invitations_pending' => (int) ($counts['invited'] ?? 0),
            'clients' => (int) ($counts['active'] ?? 0),
        ]]);
    }
}
