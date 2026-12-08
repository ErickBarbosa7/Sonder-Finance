<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /** Spec 071: motivo cuando el proveedor no puede surtir y liga la orden nueva con la rechazada. */
    public function up(): void
    {
        Schema::table('purchase_orders', function (Blueprint $table) {
            $table->string('decline_reason', 30)->nullable()->after('status');
            $table->string('decline_note', 300)->nullable()->after('decline_reason');
            $table->foreignId('replaces_order_id')->nullable()->after('quotation_id')->constrained('purchase_orders')->nullOnDelete();
            // Una solicitud puede tener una orden rechazada y su reemplazo; sigue habiendo una sola orden vigente.
            $table->dropUnique(['purchase_request_id']);
            $table->index('purchase_request_id');
        });
        DB::statement("CREATE UNIQUE INDEX purchase_orders_active_request_unique ON purchase_orders (purchase_request_id) WHERE status <> 'declined'");
    }

    public function down(): void
    {
        DB::statement('DROP INDEX IF EXISTS purchase_orders_active_request_unique');
        Schema::table('purchase_orders', function (Blueprint $table) {
            $table->dropIndex(['purchase_request_id']);
            $table->unique('purchase_request_id');
            $table->dropConstrainedForeignId('replaces_order_id');
            $table->dropColumn(['decline_reason', 'decline_note']);
        });
    }
};
