<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

/** Spec 028: companies can appear to suppliers, and suppliers can request a connection. */
return new class extends Migration
{
    public function up(): void
    {
        Schema::table('companies', function (Blueprint $table) {
            $table->string('city', 80)->nullable()->after('address');
            $table->boolean('directory_visible')->default(false)->after('logo_path');
            $table->string('directory_description', 300)->nullable()->after('directory_visible');
            $table->json('directory_categories')->nullable()->after('directory_description');
        });
        Schema::table('company_supplier', function (Blueprint $table) {
            $table->string('initiated_by', 10)->default('company')->after('status');
            $table->string('request_message', 300)->nullable()->after('initiated_by');
        });
    }

    public function down(): void
    {
        Schema::table('company_supplier', function (Blueprint $table) {
            $table->dropColumn(['initiated_by', 'request_message']);
        });
        Schema::table('companies', function (Blueprint $table) {
            $table->dropColumn(['city', 'directory_visible', 'directory_description', 'directory_categories']);
        });
    }
};
