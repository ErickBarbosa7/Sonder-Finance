<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

/** Spec 015 · RN-1: who captured the request and, if not a user, who asked for it. */
return new class extends Migration
{
    public function up(): void
    {
        Schema::table('purchase_requests', function (Blueprint $table) {
            $table->foreignId('created_by_id')->nullable()->after('requester_id')->constrained('users')->nullOnDelete();
            $table->string('requester_name', 120)->nullable()->after('created_by_id');
        });
    }

    public function down(): void
    {
        Schema::table('purchase_requests', function (Blueprint $table) {
            $table->dropConstrainedForeignId('created_by_id');
            $table->dropColumn('requester_name');
        });
    }
};
