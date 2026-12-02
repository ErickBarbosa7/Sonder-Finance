<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

/** Spec 023: a supplier can deactivate a person of its team without deleting their history. */
return new class extends Migration
{
    public function up(): void
    {
        Schema::table('supplier_user', function (Blueprint $table) {
            $table->boolean('is_active')->default(true)->after('user_id');
        });
    }

    public function down(): void
    {
        Schema::table('supplier_user', function (Blueprint $table) {
            $table->dropColumn('is_active');
        });
    }
};
