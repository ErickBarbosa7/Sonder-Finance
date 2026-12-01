<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

/** Spec 016 · CA-3: who removed a supplier from a company and when. */
return new class extends Migration
{
    public function up(): void
    {
        Schema::table('company_supplier', function (Blueprint $table) {
            $table->foreignId('removed_by')->nullable()->after('responded_at')->constrained('users')->nullOnDelete();
            $table->timestamp('removed_at')->nullable()->after('removed_by');
        });
    }

    public function down(): void
    {
        Schema::table('company_supplier', function (Blueprint $table) {
            $table->dropConstrainedForeignId('removed_by');
            $table->dropColumn('removed_at');
        });
    }
};
