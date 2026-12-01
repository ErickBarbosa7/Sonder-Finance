<?php

namespace App\Domain\Requests\Policies;

use App\Domain\Requests\Enums\RequestStatus;
use App\Domain\Requests\Models\PurchaseRequest;
use App\Models\User;

class PurchaseRequestPolicy
{
    public function view(User $user, PurchaseRequest $request): bool
    {
        return $request->requester_id === $user->id
            || $user->hasAnyRole(['owner', 'admin', 'buyer', 'approver']);
    }

    /** Aprobar o rechazar: aprobador/admin/owner que no sea el solicitante (CA-3). */
    public function decide(User $user, PurchaseRequest $request): bool
    {
        return $request->requester_id !== $user->id
            && $user->hasAnyRole(['owner', 'admin', 'approver']);
    }

    public function cancel(User $user, PurchaseRequest $request): bool
    {
        return $request->requester_id === $user->id && $request->status === RequestStatus::Pending;
    }
}
