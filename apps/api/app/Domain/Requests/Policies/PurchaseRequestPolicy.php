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

    /**
     * Aprobar o rechazar: admin que no la pidió ni la capturó (003 · CA-3, 015 · RN-2).
     * Excepción 015 · CA-5: el único admin activo puede decidir lo que él mismo capturó o pidió.
     */
    public function decide(User $user, PurchaseRequest $request): bool
    {
        if (! $user->hasRole('admin')) {
            return false;
        }

        return ! $this->involved($user, $request) || $this->isSoleAdmin($user, $request);
    }

    /** 015 · CA-5: la decisión es del mismo admin que pidió o capturó (único admin). */
    public function decidesOwn(User $user, PurchaseRequest $request): bool
    {
        return $this->involved($user, $request);
    }

    private function involved(User $user, PurchaseRequest $request): bool
    {
        return $request->requester_id === $user->id || $request->created_by_id === $user->id;
    }

    private function isSoleAdmin(User $user, PurchaseRequest $request): bool
    {
        return $request->company->users()->wherePivot('is_active', true)->whereKeyNot($user->id)->get()
            ->filter(fn (User $u) => $u->hasRole('admin'))->isEmpty();
    }

    public function cancel(User $user, PurchaseRequest $request): bool
    {
        return $request->requester_id === $user->id && $request->status === RequestStatus::Pending;
    }
}
