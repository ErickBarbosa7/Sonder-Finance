<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('company_sequences', function (Blueprint $table) {
            $table->foreignId('company_id')->constrained()->cascadeOnDelete();
            $table->string('prefix', 10);
            $table->unsignedInteger('last_value')->default(0);
            $table->primary(['company_id', 'prefix']);
        });

        Schema::create('purchase_requests', function (Blueprint $table) {
            $table->id();
            $table->foreignId('company_id')->constrained()->cascadeOnDelete();
            $table->foreignId('department_id')->nullable()->constrained()->nullOnDelete();
            $table->foreignId('requester_id')->constrained('users');
            $table->string('folio', 20);
            $table->string('title', 160);
            $table->text('justification')->nullable();
            $table->string('priority', 10)->default('normal');
            $table->date('needed_by');
            $table->string('status', 20)->default('pending')->index();
            $table->decimal('total_estimated', 14, 2)->default(0);
            $table->timestamps();
            $table->unique(['company_id', 'folio']);
            $table->index(['company_id', 'status', 'created_at']);
        });

        Schema::create('purchase_request_items', function (Blueprint $table) {
            $table->id();
            $table->foreignId('purchase_request_id')->constrained()->cascadeOnDelete();
            $table->string('description', 200);
            $table->decimal('quantity', 12, 2);
            $table->string('unit', 20);
            $table->decimal('estimated_unit_price', 14, 2)->nullable();
            $table->unsignedSmallInteger('position')->default(0);
        });

        Schema::create('status_histories', function (Blueprint $table) {
            $table->id();
            $table->morphs('subject');
            $table->string('from_status', 20)->nullable();
            $table->string('to_status', 20);
            $table->foreignId('user_id')->nullable()->constrained()->nullOnDelete();
            $table->text('comment')->nullable();
            $table->timestamp('created_at')->useCurrent();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('status_histories');
        Schema::dropIfExists('purchase_request_items');
        Schema::dropIfExists('purchase_requests');
        Schema::dropIfExists('company_sequences');
    }
};
