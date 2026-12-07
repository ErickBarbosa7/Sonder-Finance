<?php

namespace App\Domain\Suppliers\Actions;

use App\Domain\Auth\Enums\UserType;
use App\Domain\Companies\Models\Company;
use App\Domain\Suppliers\Enums\LinkStatus;
use App\Domain\Suppliers\Models\Supplier;
use App\Domain\Suppliers\Notifications\SupplierOnboarded;
use App\Models\User;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Password;
use Illuminate\Support\Facades\RateLimiter;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;

/** Spec 010: a company registers a supplier it already works with and invites it by email. */
class OnboardSupplier
{
    /**
     * @param  array{no_access?: bool, contact_name: string, email?: string|null, name: string, legal_name: string, rfc: string, phone?: string|null, city?: string|null, categories: list<string>, deliver_password?: bool}  $data
     */
    public function handle(Company $company, User $by, array $data): Supplier
    {
        $rfc = strtoupper($data['rfc']);
        if (Supplier::where('rfc', $rfc)->exists()) {
            throw ValidationException::withMessages(['rfc' => 'Este proveedor ya está en Sonder. Invítalo desde el directorio.']);
        }
        $noAccess = (bool) ($data['no_access'] ?? false); // 012 · CA-1
        if (! empty($data['email']) && ! $noAccess && User::where('email', $data['email'])->exists()) {
            throw ValidationException::withMessages(['email' => 'Este correo ya tiene una cuenta en Sonder. Busca al proveedor en el directorio.']);
        }

        [$supplier, $user] = DB::transaction(function () use ($company, $by, $data, $rfc, $noAccess) {
            $user = $noAccess ? null : User::create([
                'name' => $data['contact_name'],
                'email' => (string) $data['email'],
                'phone' => $data['phone'] ?? null,
                'type' => UserType::Supplier,
                'password' => Str::random(40),
            ]);
            $supplier = Supplier::create([
                'name' => $data['name'],
                'legal_name' => $data['legal_name'],
                'rfc' => $rfc,
                'email' => $data['email'] ?? null,
                'phone' => $data['phone'] ?? null,
                'has_portal' => ! $noAccess,
                'city' => $data['city'] ?? null,
                'categories' => $data['categories'],
                'onboarded_by_company_id' => $company->id,
            ]);
            if ($user !== null) {
                $supplier->users()->attach($user->id);
            }
            $company->suppliers()->attach($supplier->id, [
                'status' => LinkStatus::Active->value, 'invited_by' => $by->id, 'invited_at' => now(), 'responded_at' => now(),
            ]);

            return [$supplier, $user];
        });

        // Spec 051 · CA-11: con "entregar contraseña ahora" no se manda correo.
        if ($user !== null && empty($data['deliver_password'])) {
            $this->sendInvite($company, $user);
        }

        return $supplier;
    }

    /** CA-6 / RN-4: new token, at most one email per minute per supplier. */
    public function resend(Company $company, Supplier $supplier): void
    {
        abort_unless($supplier->onboarded_by_company_id === $company->id && $supplier->pendingActivation(), 404);

        $key = "supplier-invite:{$supplier->id}";
        if (RateLimiter::tooManyAttempts($key, 1)) {
            throw ValidationException::withMessages(['supplier' => 'Ya reenviamos la invitación. Espera un minuto para volver a intentarlo.']);
        }
        RateLimiter::hit($key, 60);

        $this->sendInvite($company, $supplier->users()->firstOrFail());
    }

    private function sendInvite(Company $company, User $user): void
    {
        $user->notify(new SupplierOnboarded($company, Password::broker()->createToken($user)));
    }
}
