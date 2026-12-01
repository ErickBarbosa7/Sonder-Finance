<?php

namespace App\Domain\Requests\Actions;

use App\Domain\Requests\Enums\RequestStatus;
use App\Domain\Requests\Models\PurchaseRequest;
use App\Models\User;
use App\Support\Folio\Folio;
use App\Support\Tenancy\CurrentCompany;
use Illuminate\Support\Facades\DB;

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

        return DB::transaction(function () use ($company, $requester, $data, $membership) {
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
    }
}
