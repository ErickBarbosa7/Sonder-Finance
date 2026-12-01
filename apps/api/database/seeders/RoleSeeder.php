<?php

namespace Database\Seeders;

use App\Domain\Companies\Enums\CompanyRole;
use Illuminate\Database\Seeder;
use Spatie\Permission\Models\Role;

/** Roles globales (company_id null): disponibles en todas las empresas. */
class RoleSeeder extends Seeder
{
    public function run(): void
    {
        setPermissionsTeamId(null);
        foreach (CompanyRole::cases() as $role) {
            Role::findOrCreate($role->value, 'web');
        }
    }
}
