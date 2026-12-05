<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

/** Spec 042: menu sections each user has already opened, per panel. */
return new class extends Migration
{
    public function up(): void
    {
        Schema::create('user_visited_sections', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')->constrained()->cascadeOnDelete();
            $table->string('panel', 20);
            $table->string('path', 100);
            $table->timestamp('created_at')->useCurrent();
            $table->unique(['user_id', 'panel', 'path']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('user_visited_sections');
    }
};
