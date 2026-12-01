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
            || $user->hasAnyRole(['admin', 'buyer']);
    }

    /** Aprobar o rechazar: admin que no sea el solicitante (CA-3). */
    public function decide(User $user, PurchaseRequest $request): bool
    {
        return $request->requester_id !== $user->id
            && $user->hasRole('admin');
    }

    public function cancel(User $user, PurchaseRequest $request): bool
    {
        return $request->requester_id === $user->id && $request->status === RequestStatus::Pending;
    }
}
