<?php

namespace App\Domain\Dashboard\Actions;

use App\Domain\Companies\Models\Department;
use App\Domain\Orders\Enums\OrderStatus;
use App\Domain\Orders\Models\PurchaseOrder;
use App\Domain\Requests\Enums\RequestStatus;
use App\Domain\Requests\Models\PurchaseRequest;
use App\Domain\Sourcing\Enums\QuotationStatus;
use App\Domain\Sourcing\Enums\RfqStatus;
use App\Domain\Sourcing\Models\Rfq;
use App\Http\Resources\PurchaseRequestResource;
use App\Models\User;
use App\Support\Notifications\AppNotification;
use App\Support\Tenancy\CurrentCompany;
use Illuminate\Http\Request;
use Illuminate\Notifications\DatabaseNotification;

/**
 * Inicio de Business (specs 003 · CA-5, 019 · CA-5 y 077).
 * Todo pasa por los global scopes de empresa (`BelongsToCompany`) o filtra `company_id` (CA-6).
 */
class BuildBusinessDashboard
{
    /** RN-1: elementos por grupo de "Requiere tu atención". */
    public const ATTENTION_LIMIT = 5;

    /** RN-1: notificaciones en "Actividad reciente". */
    public const ACTIVITY_LIMIT = 8;

    /** Roles que gestionan cotizaciones y órdenes (mismo criterio que RfqController y PurchaseOrderController). */
    private const BUYER_ROLES = ['admin', 'buyer'];

    public function __construct(private CurrentCompany $current) {}

    /** @return array<string, mixed> */
    public function handle(User $user, Request $request): array
    {
        $isBuyer = $user->hasAnyRole(self::BUYER_ROLES);

        return [
            'requests' => $this->requests($user),
            'attention' => PurchaseRequestResource::collection($this->approvals($user))->resolve($request),
            // CA-7: quien no gestiona cotizaciones ni órdenes no recibe esos datos.
            'sourcing' => $isBuyer ? $this->sourcing() : null,
            'orders' => $isBuyer ? $this->orders() : null,
            'activity' => $this->activity($user),
            'setup' => $user->hasRole('admin') ? $this->setup() : null,
        ];
    }

    /** @return array<string, int|string> */
    private function requests(User $user): array
    {
        $byStatus = PurchaseRequest::query()->visibleTo($user)
            ->selectRaw('status, count(*) as total, coalesce(sum(total_estimated), 0) as amount')
            ->groupBy('status')->get()->keyBy(fn (PurchaseRequest $r): string => (string) $r->getRawOriginal('status'));

        $count = fn (RequestStatus $s) => (int) ($byStatus[$s->value]->total ?? 0);

        return [
            'pending' => $count(RequestStatus::Pending),
            'approved' => $count(RequestStatus::Approved),
            'in_sourcing' => $count(RequestStatus::InSourcing),
            'rejected' => $count(RequestStatus::Rejected),
            'pending_amount' => number_format((float) ($byStatus[RequestStatus::Pending->value]->amount ?? 0), 2, '.', ''),
        ];
    }

    /** CA-3: solicitudes de otros usuarios que el admin puede decidir. */
    private function approvals(User $user)
    {
        if (! $user->hasRole('admin')) {
            return collect();
        }

        return PurchaseRequest::query()->visibleTo($user)
            ->where('status', RequestStatus::Pending)->where('requester_id', '!=', $user->id)
            ->with(['requester', 'department'])->withCount('items')->oldest('id')->limit(self::ATTENTION_LIMIT)->get();
    }

    /** CA-1 y CA-2: RFQ abiertos y los que ya tienen cotizaciones para comparar. */
    private function sourcing(): array
    {
        $submitted = fn ($q) => $q->where('status', QuotationStatus::Submitted->value);
        $open = Rfq::query()->where('status', RfqStatus::Open->value);

        $toCompare = (clone $open)->whereHas('quotations', $submitted)
            ->withCount(['quotations as quotations_count' => $submitted])
            ->with('purchaseRequest:id,title')
            ->orderBy('due_at')->limit(self::ATTENTION_LIMIT)->get();

        return [
            'open' => (clone $open)->count(),
            'to_compare' => $toCompare->map(fn (Rfq $r) => [
                'id' => $r->id,
                'folio' => $r->folio,
                'title' => $r->purchaseRequest?->title ?? '',
                'quotations' => (int) $r->getAttribute('quotations_count'),
                'due_at' => $r->due_at?->toIso8601String(),
            ])->values()->all(),
        ];
    }

    /** CA-1 y CA-4: órdenes en curso, gasto del mes y entregas por recibir. */
    private function orders(): array
    {
        $tz = config('app.timezone');
        $monthStart = now($tz)->startOfMonth();

        $toReceive = PurchaseOrder::query()->where('status', OrderStatus::Delivered->value)
            ->with('supplier:id,name')->oldest('updated_at')->limit(self::ATTENTION_LIMIT)->get();

        return [
            'in_progress' => PurchaseOrder::query()->whereIn('status', OrderStatus::inProgressValues())->count(),
            'month_spend' => number_format((float) PurchaseOrder::query()
                ->whereIn('status', OrderStatus::spendValues())
                ->whereBetween('created_at', [$monthStart, $monthStart->copy()->endOfMonth()])
                ->sum('total'), 2, '.', ''),
            'to_receive' => $toReceive->map(fn (PurchaseOrder $o) => [
                'id' => $o->id,
                'folio' => $o->folio,
                'supplier' => $o->supplier?->name ?? '',
                'total' => (string) $o->total,
            ])->values()->all(),
        ];
    }

    /** CA-5: últimas notificaciones del usuario en la empresa activa. */
    private function activity(User $user): array
    {
        return $user->notifications()
            ->where('data->app', AppNotification::BUSINESS)
            ->where('data->company_id', $this->current->id())
            ->latest()->latest('id')->limit(self::ACTIVITY_LIMIT)->get()
            ->map(fn (DatabaseNotification $n) => [
                'id' => $n->id,
                'title' => $n->data['title'] ?? '',
                'body' => $n->data['body'] ?? '',
                'path' => $n->data['path'] ?? null,
                'at' => $n->created_at?->toIso8601String(),
            ])->values()->all();
    }

    /**
     * Spec 019 · CA-5: avance de los primeros pasos de la empresa.
     *
     * @return array{departments: bool, team: bool, suppliers: bool, first_request: bool}
     */
    private function setup(): array
    {
        $company = $this->current->require();

        return [
            'departments' => Department::count() > 1,
            'team' => $company->users()->count() > 1,
            'suppliers' => $company->suppliers()->where('company_supplier.status', 'active')->exists(),
            'first_request' => PurchaseRequest::query()->exists(),
        ];
    }
}
