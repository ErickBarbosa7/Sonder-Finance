<?php

namespace App\Domain\Companies\Actions;

use App\Domain\Auth\Enums\UserType;
use App\Domain\Companies\Enums\CompanyRole;
use App\Domain\Companies\Models\Company;
use App\Domain\Companies\Models\Department;
use App\Models\User;
use Illuminate\Support\Facades\DB;

/** Spec 019 · CA-2: alta pública de una empresa con su primer usuario. */
class RegisterCompany
{
    /**
     * @param  array{company: array{name: string, rfc?: string|null}, user: array{name: string, email: string, password: string}}  $data
     */
    public function handle(array $data): User
    {
        return DB::transaction(function () use ($data) {
            $company = Company::create([
                'name' => $data['company']['name'],
                'rfc' => isset($data['company']['rfc']) && $data['company']['rfc'] !== '' ? strtoupper($data['company']['rfc']) : null,
            ]);
            $department = Department::withoutGlobalScopes()->forceCreate(['company_id' => $company->id, 'name' => 'General']);

            $user = User::create([
                'name' => $data['user']['name'],
                'email' => strtolower($data['user']['email']),
                'password' => $data['user']['password'],
                'type' => UserType::Company,
            ]);
            $user->forceFill(['email_verified_at' => now()])->save(); // eligió su propia contraseña: no es invitación pendiente
            $company->users()->attach($user->id, ['department_id' => $department->id]);
            setPermissionsTeamId($company->id);
            $user->syncRoles([CompanyRole::Admin->value, CompanyRole::Buyer->value]);

            return $user;
        });
    }
}
