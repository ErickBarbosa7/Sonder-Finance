<?php

namespace App\Http\Controllers\Api\V1;

use App\Domain\Requests\Enums\RequestStatus;
use App\Domain\Requests\Models\PurchaseRequest;
use App\Http\Controllers\Controller;
use App\Http\Resources\PurchaseRequestResource;
use App\Models\User;
use App\Domain\Companies\Models\Department;
use App\Support\Tenancy\CurrentCompany;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class DashboardController extends Controller
{
    public function __invoke(Request $request): JsonResponse
    {
        /** @var User $user */
        $user = $request->user();
        $base = PurchaseRequest::query()->visibleTo($user);

        $byStatus = (clone $base)->selectRaw('status, count(*) as total, coalesce(sum(total_estimated), 0) as amount')
            ->groupBy('status')->get()->keyBy(fn (PurchaseRequest $r): string => (string) $r->getRawOriginal('status'));

        $attention = $user->hasAnyRole(['admin'])
            ? (clone $base)->where('status', RequestStatus::Pending)->where('requester_id', '!=', $user->id)
                ->with(['requester', 'department'])->withCount('items')->oldest('id')->limit(5)->get()
            : collect();

        $count = fn (RequestStatus $s) => (int) ($byStatus[$s->value]->total ?? 0);

        return response()->json(['data' => [
            'requests' => [
                'pending' => $count(RequestStatus::Pending),
                'approved' => $count(RequestStatus::Approved),
                'in_sourcing' => $count(RequestStatus::InSourcing),
                'rejected' => $count(RequestStatus::Rejected),
                'pending_amount' => number_format((float) ($byStatus[RequestStatus::Pending->value]->amount ?? 0), 2, '.', ''),
            ],
            'attention' => PurchaseRequestResource::collection($attention)->resolve($request),
            'setup' => $user->hasRole('admin') ? $this->setup() : null,
        ]]);
    }

    /**
     * Spec 019 · CA-5: avance de los primeros pasos de la empresa.
     *
     * @return array{departments: bool, team: bool, suppliers: bool, first_request: bool}
     */
    private function setup(): array
    {
        $company = app(CurrentCompany::class)->require();

        return [
            'departments' => Department::count() > 1,
            'team' => $company->users()->count() > 1,
            'suppliers' => $company->suppliers()->where('company_supplier.status', 'active')->exists(),
            'first_request' => PurchaseRequest::query()->exists(),
        ];
    }
}
