<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;

/** Spec 069: invitaciones re-enviadas por la empresa que quedaron marcadas como pedidas por el proveedor. */
return new class extends Migration
{
    public function up(): void
    {
        DB::table('company_supplier')->where('status', 'invited')->where('initiated_by', 'supplier')
            ->update(['initiated_by' => 'company', 'request_message' => null]);
    }

    public function down(): void {}
};
