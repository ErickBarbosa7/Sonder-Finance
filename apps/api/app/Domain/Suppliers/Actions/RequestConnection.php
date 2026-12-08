<?php

namespace App\Domain\Suppliers\Actions;

use App\Domain\Companies\Models\Company;
use App\Domain\Suppliers\Enums\LinkStatus;
use App\Domain\Suppliers\Models\CompanySupplier;
use App\Domain\Suppliers\Models\Supplier;
use App\Models\User;
use App\Support\Notifications\AppNotification;
use Illuminate\Support\Facades\Notification;
use Illuminate\Validation\ValidationException;

/** Spec 028 · CA-3, CA-7, RN-2, RN-3: el proveedor pide conectarse a una empresa visible. */
class RequestConnection
{
    public const RETRY_DAYS = 30;

    public const MAX_PENDING = 10;

    public function handle(Supplier $supplier, Company $company, ?string $message): CompanySupplier
    {
        abort_unless($company->directory_visible, 404); // CA-1: una empresa apagada no existe para el proveedor.

        $link = CompanySupplier::where('company_id', $company->id)->where('supplier_id', $supplier->id)->first();
        $this->guard($link);

        $pending = CompanySupplier::where('supplier_id', $supplier->id)->where('status', LinkStatus::Requested->value)->count();
        if ($pending >= self::MAX_PENDING) {
            throw ValidationException::withMessages(['company' => 'Tienes '.self::MAX_PENDING.' solicitudes pendientes. Espera respuesta o cancela alguna.']);
        }

        $attrs = [
            'status' => LinkStatus::Requested->value, 'initiated_by' => 'supplier', 'request_message' => $message !== null ? trim($message) : null,
            'invited_by' => null, 'invited_at' => now(), 'responded_at' => null, 'removed_by' => null, 'removed_at' => null,
        ];
        if ($link === null) {
            $link = CompanySupplier::create(['company_id' => $company->id, 'supplier_id' => $supplier->id, ...$attrs]);
        } else {
            $link->update($attrs);
        }

        Notification::send($this->recipients($company), (new AppNotification(
            'connection_requested',
            "{$supplier->name} quiere trabajar con ustedes",
            ["{$supplier->name} pidió ser proveedor de {$company->name}. Revisa su perfil y responde."],
            AppNotification::BUSINESS, '/proveedores?vista=solicitudes', $company->id,
        ))->withMail('Ver solicitud'));

        return $link;
    }

    private function guard(?CompanySupplier $link): void
    {
        $fail = fn (string $m) => throw ValidationException::withMessages(['company' => $m]);

        match ($link?->status) {
            LinkStatus::Active => $fail('Ya trabajas con esta empresa.'),
            LinkStatus::Invited => $fail('Esta empresa ya te invitó. Responde su invitación en la pestaña Invitaciones.'),
            LinkStatus::Requested => $fail('Ya enviaste una solicitud a esta empresa. Espera su respuesta.'),
            LinkStatus::Rejected, LinkStatus::Removed => $this->guardWait($link),
            null => null,
        };
    }

    /** CA-6: tras un rechazo o una baja, 30 días antes de volver a pedir. */
    private function guardWait(CompanySupplier $link): void
    {
        $retryAt = self::retryAt($link);
        if ($retryAt !== null) {
            throw ValidationException::withMessages(['company' => 'Podrás volver a pedirlo el '.$retryAt->locale('es')->isoFormat('D [de] MMMM').'.']);
        }
    }

    /** Spec 075: desde cuándo puede volver a pedir conexión; null si ya puede (o nunca hubo rechazo ni baja). */
    public static function retryAt(?CompanySupplier $link): ?\Carbon\CarbonInterface
    {
        if (! in_array($link?->status, [LinkStatus::Rejected, LinkStatus::Removed], true)) {
            return null;
        }
        $since = $link->status === LinkStatus::Removed ? $link->removed_at : $link->responded_at;
        $retryAt = $since?->copy()->addDays(self::RETRY_DAYS);

        return $retryAt?->isFuture() ? $retryAt : null;
    }

    /** Admin y compradores activos de la empresa (RN-1). @return \Illuminate\Support\Collection<int, User> */
    public function recipients(Company $company)
    {
        return $company->users()->wherePivot('is_active', true)->get()
            ->filter(fn (User $u) => array_intersect(['admin', 'buyer'], $u->rolesIn($company)) !== [])->values();
    }
}
