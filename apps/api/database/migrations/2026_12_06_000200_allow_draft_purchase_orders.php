<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;

/** Spec 046: a draft order has no supplier and no folio until it is issued. */
return new class extends Migration
{
    public function up(): void
    {
        DB::statement('ALTER TABLE purchase_orders ALTER COLUMN supplier_id DROP NOT NULL');
        DB::statement('ALTER TABLE purchase_orders ALTER COLUMN folio DROP NOT NULL');
    }

    public function down(): void
    {
        DB::table('purchase_orders')->where('status', 'draft')->delete();
        DB::statement('ALTER TABLE purchase_orders ALTER COLUMN supplier_id SET NOT NULL');
        DB::statement('ALTER TABLE purchase_orders ALTER COLUMN folio SET NOT NULL');
    }
};
