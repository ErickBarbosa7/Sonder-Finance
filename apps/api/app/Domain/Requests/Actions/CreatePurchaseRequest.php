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
     * Spec 015: `$creator` captures it; `requester_id` (another user) or `requester_name` (free text) say who asked.
     *
     * @param  array{title: string, justification?: string|null, priority: string, needed_by: string, items: list<array{description: string, quantity: numeric, unit: string, estimated_unit_price?: numeric|null}>, requester_id?: int|null, requester_name?: string|null}  $data
     */
    public function handle(User $creator, array $data): PurchaseRequest
    {
        $company = $this->current->require();
        $onBehalf = ! empty($data['requester_id']) && (int) $data['requester_id'] !== $creator->id;
        $requester = $onBehalf ? $company->users()->whereKey($data['requester_id'])->firstOrFail() : $creator;
        $captured = $onBehalf || ! empty($data['requester_name']);
        $membership = $company->users()->whereKey($requester->id)->first()?->getRelation('pivot');

        $request = DB::transaction(function () use ($company, $requester, $creator, $captured, $data, $membership) {
            $total = collect($data['items'])->sum(fn ($i) => (float) $i['quantity'] * (float) ($i['estimated_unit_price'] ?? 0));

            $request = PurchaseRequest::create([
                'department_id' => $membership?->department_id,
                'requester_id' => $requester->id,
                'created_by_id' => $captured ? $creator->id : null,
                'requester_name' => $data['requester_name'] ?? null,
                'folio' => Folio::next($company->id, 'SOL'),
                'title' => $data['title'],
                'justification' => $data['justification'] ?? null,
                'priority' => $data['priority'],
                'needed_by' => $data['needed_by'],
                'status' => RequestStatus::Pending,
                'total_estimated' => round($total, 2),
            ]);

            foreach ($data['items'] as $position => $item) {
                $item = array_intersect_key($item, array_flip(['description', 'quantity', 'unit', 'estimated_unit_price']));
                $request->items()->create([...$item, 'position' => $position]);
            }

            $request->recordStatus(null, RequestStatus::Pending, $captured ? $creator : $requester,
                $captured ? 'Capturada por '.$creator->name.' a nombre de '.($data['requester_name'] ?? $requester->name).'.' : null);

            return $request;
        });

        $this->notifyApprovers($request, $creator, $requester);

        return $request;
    }

    /** RN-2 (009): todos los admin activos; nunca el solicitante. */
    private function notifyApprovers(PurchaseRequest $request, User $creator, User $requester): void
    {
        $company = $this->current->require();
        $recipients = $company->users()->wherePivot('is_active', true)->whereKeyNot([$requester->id, $creator->id])->get()
            ->filter(fn (User $u) => $u->hasRole('admin'));

        Notification::send($recipients, new AppNotification(
            'request_submitted',
            ($request->requester_name ?? $requester->name)." envió la solicitud {$request->folio}",
            ["{$request->title} · $".number_format((float) $request->total_estimated, 2).' estimado.'],
            AppNotification::BUSINESS, '/aprobaciones', $company->id,
        ));
    }
}
