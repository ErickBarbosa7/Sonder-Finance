<?php

namespace App\Domain\Requests\Actions;

use App\Domain\Requests\Enums\RequestStatus;
use App\Domain\Requests\Models\PurchaseRequest;
use App\Models\User;
use App\Support\Folio\Folio;
use App\Support\Notifications\AppNotification;
use App\Support\Tenancy\CurrentCompany;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Notification;

class CreatePurchaseRequest
{
    public function __construct(private CurrentCompany $current) {}

    /**
     * @param  array{title: string, justification?: string|null, priority: string, needed_by: string, items: list<array{description: string, quantity: numeric, unit: string, estimated_unit_price?: numeric|null}>}  $data
     */
    public function handle(User $requester, array $data): PurchaseRequest
    {
        $company = $this->current->require();
        $membership = $company->users()->whereKey($requester->id)->first()?->getRelation('pivot');

        $request = DB::transaction(function () use ($company, $requester, $data, $membership) {
            $total = collect($data['items'])->sum(fn ($i) => (float) $i['quantity'] * (float) ($i['estimated_unit_price'] ?? 0));

            $request = PurchaseRequest::create([
                'department_id' => $membership?->department_id,
                'requester_id' => $requester->id,
                'folio' => Folio::next($company->id, 'SOL'),
                'title' => $data['title'],
                'justification' => $data['justification'] ?? null,
                'priority' => $data['priority'],
                'needed_by' => $data['needed_by'],
                'status' => RequestStatus::Pending,
                'total_estimated' => round($total, 2),
            ]);

            foreach ($data['items'] as $position => $item) {
                $request->items()->create([...$item, 'position' => $position]);
            }

            $request->recordStatus(null, RequestStatus::Pending, $requester);

            return $request;
        });

        $this->notifyApprovers($request, $requester, $membership?->department_id);

        return $request;
    }

    /** RN-3 (007): aprobadores del departamento, más owner y admin; nunca el solicitante. */
    private function notifyApprovers(PurchaseRequest $request, User $requester, ?int $departmentId): void
    {
        $company = $this->current->require();
        $recipients = $company->users()->wherePivot('is_active', true)->whereKeyNot($requester->id)->get()
            ->filter(fn (User $u) => $u->hasAnyRole(['owner', 'admin'])
                || ($u->hasRole('approver') && $departmentId !== null && $u->getRelation('pivot')->department_id === $departmentId));

        Notification::send($recipients, new AppNotification(
            'request_submitted',
            "{$requester->name} envió la solicitud {$request->folio}",
            ["{$request->title} · $".number_format((float) $request->total_estimated, 2).' estimado.'],
            AppNotification::BUSINESS, '/aprobaciones', $company->id,
        ));
    }
}
