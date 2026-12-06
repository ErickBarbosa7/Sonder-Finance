<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

/** Spec 047: an admin can hand out a temporary password; the person must replace it on first login. */
return new class extends Migration
{
    public function up(): void
    {
        Schema::table('users', function (Blueprint $table) {
            $table->boolean('must_change_password')->default(false)->after('password');
            $table->foreignId('password_assigned_by')->nullable()->after('must_change_password')->constrained('users')->nullOnDelete();
            $table->timestamp('password_assigned_at')->nullable()->after('password_assigned_by');
        });
    }

    public function down(): void
    {
        Schema::table('users', function (Blueprint $table) {
            $table->dropConstrainedForeignId('password_assigned_by');
            $table->dropColumn(['must_change_password', 'password_assigned_at']);
        });
    }
};
