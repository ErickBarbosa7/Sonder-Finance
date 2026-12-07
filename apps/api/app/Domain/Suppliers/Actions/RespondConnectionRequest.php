<?php

namespace App\Domain\Suppliers\Actions;

use App\Domain\Companies\Models\Company;
use App\Domain\Suppliers\Enums\LinkStatus;
use App\Domain\Suppliers\Models\CompanySupplier;
use App\Support\Notifications\AppNotification;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Notification;

/** Spec 028 · CA-5, CA-6: la empresa acepta o rechaza; el proveedor cancela una solicitud pendiente. */
class RespondConnectionRequest
{
    public function accept(Company $company, int $linkId): CompanySupplier
    {
        $link = $this->pending($company, $linkId);
        DB::transaction(fn () => $link->update(['status' => LinkStatus::Active->value, 'responded_at' => now()]));

        Notification::send($link->supplier->activeUsers, (new AppNotification(
            'connection_accepted',
            "{$company->name} aceptó tu solicitud",
            ["Ya eres proveedor de {$company->name}. Te avisaremos cuando te pida cotizaciones."],
            AppNotification::SUPPLIERS, '/clientes?vista=active', $company->id,
        ))->withMail('Ver mis clientes'));

        return $link;
    }

    /** CA-6: sin motivo, el proveedor solo ve que no fue aceptada. */
    public function reject(Company $company, int $linkId): CompanySupplier
    {
        $link = $this->pending($company, $linkId);
        $link->update(['status' => LinkStatus::Rejected->value, 'responded_at' => now()]);

        Notification::send($link->supplier->activeUsers, new AppNotification(
            'connection_rejected',
            "{$company->name} no aceptó tu solicitud",
            ["Podrás volver a pedirlo en ".RequestConnection::RETRY_DAYS.' días.'],
            AppNotification::SUPPLIERS, '/clientes?vista=sent', $company->id,
        ));

        return $link;
    }

    /** RN-2: el proveedor puede retirar su solicitud mientras nadie la responda. */
    public function cancel(int $supplierId, int $linkId): void
    {
        $link = CompanySupplier::where('supplier_id', $supplierId)->where('initiated_by', 'supplier')
            ->where('status', LinkStatus::Requested->value)->findOrFail($linkId);
        $link->delete();
    }

    private function pending(Company $company, int $linkId): CompanySupplier
    {
        $link = CompanySupplier::with('supplier.activeUsers')->where('company_id', $company->id)->findOrFail($linkId);
        abort_if($link->status !== LinkStatus::Requested, 409, 'Esta solicitud ya fue respondida o el proveedor la retiró.');

        return $link;
    }
}
