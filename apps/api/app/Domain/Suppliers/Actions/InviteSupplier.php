<?php

namespace App\Domain\Suppliers\Actions;

use App\Domain\Companies\Models\Company;
use App\Domain\Suppliers\Enums\LinkStatus;
use App\Domain\Suppliers\Models\Supplier;
use App\Domain\Suppliers\Notifications\InvitedBySupplierCompany;
use App\Models\User;
use Illuminate\Support\Facades\Notification;
use Illuminate\Validation\ValidationException;

class InviteSupplier
{
    public function handle(Company $company, Supplier $supplier, User $by): void
    {
        $link = $company->suppliers()->whereKey($supplier->id)->first()?->getRelation('link');

        if ($link?->status === LinkStatus::Active) {
            throw ValidationException::withMessages(['supplier' => 'Este proveedor ya trabaja con tu empresa.']);
        }
        if ($link?->status === LinkStatus::Invited) {
            throw ValidationException::withMessages(['supplier' => 'Ya enviaste una invitación a este proveedor.']);
        }

        $attrs = ['status' => LinkStatus::Invited->value, 'invited_by' => $by->id, 'invited_at' => now(), 'responded_at' => null];
        $link === null
            ? $company->suppliers()->attach($supplier->id, $attrs)
            : $company->suppliers()->updateExistingPivot($supplier->id, $attrs); // RN-3 re-invitar tras rechazo

        Notification::send($supplier->users, new InvitedBySupplierCompany($company));
    }
}
