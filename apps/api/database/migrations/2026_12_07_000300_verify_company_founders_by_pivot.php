<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;

return new class extends Migration
{
    /**
     * El fundador es la primera fila de company_user de cada empresa, no el user_id menor:
     * un usuario que ya existía (p. ej. de otra empresa) puede tener un id menor que el fundador.
     */
    public function up(): void
    {
        $firstRows = DB::table('company_user')->groupBy('company_id')->selectRaw('MIN(id) as id');
        $founders = DB::table('company_user')->whereIn('id', $firstRows)->select('user_id');

        DB::table('users')->whereNull('email_verified_at')->whereIn('id', $founders)->update(['email_verified_at' => now()]);
    }

    public function down(): void {}
};
