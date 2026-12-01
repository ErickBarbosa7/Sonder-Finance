<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

/** Spec 012: quotations captured by the buyer and suppliers without portal access. */
return new class extends Migration
{
    public function up(): void
    {
        Schema::table('quotations', function (Blueprint $table) {
            $table->foreignId('captured_by_id')->nullable()->after('submitted_by')->constrained('users')->nullOnDelete();
            $table->string('source', 20)->nullable()->after('captured_by_id');
            $table->string('attachment_path')->nullable()->after('source');
            $table->string('attachment_name')->nullable()->after('attachment_path');
        });
        Schema::table('suppliers', function (Blueprint $table) {
            $table->boolean('has_portal')->default(true)->after('onboarded_by_company_id');
            $table->string('email', 160)->nullable()->change();
        });
    }

    public function down(): void
    {
        Schema::table('quotations', function (Blueprint $table) {
            $table->dropConstrainedForeignId('captured_by_id');
            $table->dropColumn(['source', 'attachment_path', 'attachment_name']);
        });
        Schema::table('suppliers', function (Blueprint $table) {
            $table->dropColumn('has_portal');
        });
    }
};
