<?php

namespace App\Domain\Companies\Actions;

use App\Domain\Auth\Enums\UserType;
use App\Domain\Companies\Models\Company;
use App\Domain\Companies\Notifications\InvitedToCompany;
use App\Models\User;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Password;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;

class InviteUserToCompany
{
    /**
     * @param  array{name: string, email: string, phone?: string|null, department_id?: int|null, roles: list<string>, deliver_password?: bool}  $data
     */
    public function handle(Company $company, array $data): User
    {
        return DB::transaction(function () use ($company, $data) {
            $user = User::firstWhere('email', $data['email']);
            $isNew = $user === null;
            if (! $isNew && ! empty($data['deliver_password'])) {
                throw ValidationException::withMessages(['email' => 'Esa persona ya tiene cuenta en Sonder: no se le puede dar una contraseña nueva desde aquí.']);
            }

            if ($user !== null && $user->type !== UserType::Company) {
                throw ValidationException::withMessages(['email' => 'Este correo pertenece a una cuenta de proveedor.']);
            }
            if ($user !== null && $company->users()->whereKey($user->id)->exists()) {
                throw ValidationException::withMessages(['email' => 'Esta persona ya pertenece a la empresa.']);
            }

            $user ??= User::create([
                'name' => $data['name'],
                'email' => $data['email'],
                'phone' => $data['phone'] ?? null,
                'type' => UserType::Company,
                'password' => Str::random(40),
            ]);

            $company->users()->attach($user->id, ['department_id' => $data['department_id'] ?? null]);
            setPermissionsTeamId($company->id);
            $user->syncRoles($data['roles']);

            // Spec 053 · CA-11: con "entregar contraseña ahora" no se manda correo; la entrega el admin.
            if ($isNew && empty($data['deliver_password'])) {
                $token = Password::broker()->createToken($user);
                $user->notify(new InvitedToCompany($company, $token));
            }

            return $user;
        });
    }
}
