<?php

namespace App\Domain\Suppliers\Actions;

use App\Domain\Companies\Models\Company;
use App\Domain\Orders\Enums\OrderStatus;
use App\Domain\Orders\Models\PurchaseOrder;
use App\Domain\Sourcing\Enums\RfqStatus;
use App\Domain\Suppliers\Enums\LinkStatus;
use App\Domain\Suppliers\Models\Supplier;
use App\Domain\Suppliers\Notifications\SupplierOnboarded;
use App\Models\User;
use App\Support\Notifications\AppNotification;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Notification;
use Illuminate\Support\Facades\Password;
use Illuminate\Validation\ValidationException;

/** Spec 016 · Editar y quitar proveedores de una empresa. */
class ManageCompanySupplier
{
    /**
     * CA-1, CA-2: solo proveedores dados de alta por la empresa que aún no activan su cuenta.
     *
     * @param  array{name: string, legal_name: string, rfc: string, contact_name?: string|null, email?: string|null, phone?: string|null, city?: string|null, categories: list<string>}  $data
     */
    public function update(Company $company, Supplier $supplier, array $data): Supplier
    {
        abort_unless($supplier->onboarded_by_company_id === $company->id && ($supplier->pendingActivation() || ! $supplier->has_portal), 403,
            'Estos datos los actualiza el proveedor desde su portal.');

        /** @var User|null $contact */
        $contact = $supplier->users()->first();
        $rfc = strtoupper($data['rfc']);
        if (Supplier::where('rfc', $rfc)->whereKeyNot($supplier->id)->exists()) {
            throw ValidationException::withMessages(['rfc' => 'Este RFC ya pertenece a otro proveedor en Sonder.']);
        }
        if (! empty($data['email']) && User::where('email', $data['email'])->when($contact, fn ($q) => $q->whereKeyNot($contact->id))->exists() && $contact !== null) {
            throw ValidationException::withMessages(['email' => 'Este correo ya tiene una cuenta en Sonder.']);
        }
        $emailChanged = $contact instanceof User && ! empty($data['email']) && $contact->email !== $data['email'];

        DB::transaction(function () use ($supplier, $contact, $data, $rfc) {
            $supplier->update([
                'name' => $data['name'], 'legal_name' => $data['legal_name'], 'rfc' => $rfc, 'email' => $data['email'] ?? null,
                'phone' => $data['phone'] ?? null, 'city' => $data['city'] ?? null, 'categories' => $data['categories'],
            ]);
            $contact?->update(['name' => $data['contact_name'] ?? $contact->name, 'email' => $data['email'] ?? $contact->email, 'phone' => $data['phone'] ?? null]);
        });

        if ($emailChanged) {
            /** @var User $contact */
            $contact->refresh()->notify(new SupplierOnboarded($company, Password::broker()->createToken($contact)));
        }

        return $supplier->refresh();
    }

    /** CA-3, CA-4, CA-7, CA-8. Devuelve true si además se borró el registro (error de captura). */
    public function remove(Company $company, Supplier $supplier, User $by): bool
    {
        $link = $company->suppliers()->whereKey($supplier->id)->first()?->getRelation('link');
        abort_if($link === null || in_array($link->status, [LinkStatus::Removed, LinkStatus::Requested], true), 404);

        $open = $this->openWork($company, $supplier);
        if ($open > 0) {
            abort(409, "Tiene {$open} ".($open === 1 ? 'cotización u orden' : 'cotizaciones u órdenes').' en curso. Ciérralas o cancélalas antes de quitarlo.');
        }

        if ($this->isCaptureMistake($company, $supplier)) {
            DB::transaction(function () use ($supplier) {
                $users = $supplier->users()->get();
                $supplier->delete();
                $users->each(fn (User $u) => $u->delete());
            });

            return true;
        }

        $company->suppliers()->updateExistingPivot($supplier->id, [
            'status' => LinkStatus::Removed->value, 'removed_by' => $by->id, 'removed_at' => now(),
        ]);

        $active = $supplier->users()->whereNotNull('email_verified_at')->get();
        if ($active->isNotEmpty() || $supplier->onboarded_by_company_id === null) {
            Notification::send($supplier->activeUsers, new AppNotification(
                'supplier_removed',
                "{$company->name} ya no te tiene en su lista de proveedores",
                ['Ya no recibirás sus solicitudes de cotización. Tu historial con esta empresa se conserva.'],
                AppNotification::SUPPLIERS, '/clientes?vista=invitations', $company->id,
            ));
        }

        return false;
    }

    /** CA-6 y spec 067: volver a agregar un proveedor quitado que no tiene portal propio. */
    public function restore(Company $company, Supplier $supplier, User $by): void
    {
        $company->suppliers()->updateExistingPivot($supplier->id, [
            'status' => LinkStatus::Active->value, 'invited_by' => $by->id, 'invited_at' => now(), 'responded_at' => now(),
            'removed_by' => null, 'removed_at' => null,
        ]);
    }

    private function openWork(Company $company, Supplier $supplier): int
    {
        $rfqs = DB::table('rfq_supplier')->join('rfqs', 'rfqs.id', '=', 'rfq_supplier.rfq_id')
            ->where('rfqs.company_id', $company->id)->where('rfq_supplier.supplier_id', $supplier->id)
            ->where('rfqs.status', RfqStatus::Open->value)->count();
        $orders = PurchaseOrder::withoutGlobalScopes()->where('company_id', $company->id)->where('supplier_id', $supplier->id)
            ->where('status', '!=', OrderStatus::Closed->value)->count();

        return $rfqs + $orders;
    }

    private function isCaptureMistake(Company $company, Supplier $supplier): bool
    {
        return $supplier->onboarded_by_company_id === $company->id
            && ($supplier->pendingActivation() || ! $supplier->has_portal)
            && DB::table('company_supplier')->where('supplier_id', $supplier->id)->where('company_id', '!=', $company->id)->doesntExist()
            && DB::table('rfq_supplier')->where('supplier_id', $supplier->id)->doesntExist()
            && PurchaseOrder::withoutGlobalScopes()->where('supplier_id', $supplier->id)->doesntExist();
    }
}
