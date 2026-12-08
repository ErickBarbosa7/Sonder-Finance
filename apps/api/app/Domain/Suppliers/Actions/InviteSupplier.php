<?php

namespace App\Domain\Suppliers\Actions;

use App\Domain\Companies\Models\Company;
use App\Domain\Suppliers\Enums\LinkStatus;
use App\Domain\Suppliers\Models\Supplier;
use App\Models\User;
use App\Support\Notifications\AppNotification;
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

        if ($link?->status === LinkStatus::Requested) { // 028: ya pidió conexión, basta aceptar.
            throw ValidationException::withMessages(['supplier' => 'Este proveedor ya te pidió conexión. Acéptalo en Proveedores, pestaña Solicitudes.']);
        }

        // Spec 067: un proveedor quitado decide si vuelve. Solo el que no tiene portal (lo maneja la empresa) vuelve directo.
        if ($link?->status === LinkStatus::Removed && ! $supplier->has_portal) {
            app(ManageCompanySupplier::class)->restore($company, $supplier, $by);

            return;
        }

        $attrs = [
            'status' => LinkStatus::Invited->value, 'invited_by' => $by->id, 'invited_at' => now(), 'responded_at' => null,
            'removed_by' => null, 'removed_at' => null,
            // Spec 069: la invitación es de la empresa aunque antes el proveedor haya pedido la conexión.
            'initiated_by' => 'company', 'request_message' => null,
        ];
        $link === null
            ? $company->suppliers()->attach($supplier->id, $attrs)
            : $company->suppliers()->updateExistingPivot($supplier->id, $attrs); // RN-3 y 067: re-invitar tras rechazo o baja

        Notification::send($supplier->activeUsers, (new AppNotification(
            'supplier_invited',
            "{$company->name} quiere trabajar contigo en Sonder",
            ["{$company->name} te invitó a ser su proveedor. Al aceptar podrás recibir sus solicitudes de cotización."],
            AppNotification::SUPPLIERS, '/clientes?vista=invitations', $company->id,
        ))->withMail('Ver invitación'));
    }
}
