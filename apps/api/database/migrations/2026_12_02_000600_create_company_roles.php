<?php

use App\Domain\Companies\Enums\CompanyRole;
use Illuminate\Database\Migrations\Migration;
use Spatie\Permission\Models\Role;

/** Spec 019 · CA-4: los roles existen con solo migrar; producción no necesita seeders. */
return new class extends Migration
{
    public function up(): void
    {
        setPermissionsTeamId(null);
        foreach (CompanyRole::cases() as $role) {
            Role::findOrCreate($role->value, 'web');
        }
        app('cache')->forget(config('permission.cache.key'));
    }

    public function down(): void
    {
        // Se conservan: hay usuarios que dependen de ellos.
    }
};
