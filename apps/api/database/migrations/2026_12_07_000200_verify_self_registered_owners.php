<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;

return new class extends Migration
{
    /** Quien creó su proveedor por su cuenta eligió su contraseña: no es una invitación pendiente. */
    public function up(): void
    {
        $owners = DB::table('supplier_user')
            ->join('suppliers', 'suppliers.id', '=', 'supplier_user.supplier_id')
            ->whereNull('suppliers.onboarded_by_company_id')
            ->groupBy('supplier_user.supplier_id')
            ->selectRaw('MIN(supplier_user.user_id) as user_id');

        DB::table('users')->whereNull('email_verified_at')->whereIn('id', $owners)->update(['email_verified_at' => now()]);

        // Lo mismo para quien creó su empresa: es la primera persona de cada empresa.
        $founders = DB::table('company_user')->groupBy('company_id')->selectRaw('MIN(user_id) as user_id');
        DB::table('users')->whereNull('email_verified_at')->whereIn('id', $founders)->update(['email_verified_at' => now()]);
    }

    public function down(): void {}
};
