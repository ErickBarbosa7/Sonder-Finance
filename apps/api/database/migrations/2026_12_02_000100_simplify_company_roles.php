<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;

/**
 * Spec 009 · CA-2: owner and approver collapse into admin without anyone losing access.
 */
return new class extends Migration
{
    public function up(): void
    {
        DB::transaction(function () {
            $admin = DB::table('roles')->where('name', 'admin')->where('guard_name', 'web')->value('id')
                ?? DB::table('roles')->insertGetId(['name' => 'admin', 'guard_name' => 'web', 'created_at' => now(), 'updated_at' => now()]);
            $legacy = DB::table('roles')->whereIn('name', ['owner', 'approver'])->pluck('id');
            if ($legacy->isEmpty()) {
                return;
            }

            $assignments = DB::table('model_has_roles')->whereIn('role_id', $legacy)
                ->select('model_type', 'model_id', 'company_id')->distinct()->get();
            foreach ($assignments as $a) {
                DB::table('model_has_roles')->insertOrIgnore([
                    'role_id' => $admin, 'model_type' => $a->model_type, 'model_id' => $a->model_id, 'company_id' => $a->company_id,
                ]);
            }

            DB::table('model_has_roles')->whereIn('role_id', $legacy)->delete();
            DB::table('role_has_permissions')->whereIn('role_id', $legacy)->delete();
            DB::table('roles')->whereIn('id', $legacy)->delete();
        });
        app('cache')->forget(config('permission.cache.key'));
    }

    public function down(): void
    {
        // Irreversible by design: we cannot know who was owner or approver. Roles are recreated empty.
        foreach (['owner', 'approver'] as $name) {
            DB::table('roles')->insertOrIgnore(['name' => $name, 'guard_name' => 'web', 'created_at' => now(), 'updated_at' => now()]);
        }
    }
};
