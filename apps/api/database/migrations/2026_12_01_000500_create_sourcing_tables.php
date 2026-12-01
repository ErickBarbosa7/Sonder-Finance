<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('rfqs', function (Blueprint $table) {
            $table->id();
            $table->foreignId('company_id')->constrained()->cascadeOnDelete();
            $table->foreignId('purchase_request_id')->constrained()->cascadeOnDelete();
            $table->foreignId('created_by')->constrained('users');
            $table->string('folio', 20);
            $table->timestamp('due_at');
            $table->text('notes')->nullable();
            $table->string('status', 20)->default('open')->index();
            $table->unsignedBigInteger('awarded_quotation_id')->nullable();
            $table->timestamps();
            $table->unique(['company_id', 'folio']);
        });

        Schema::create('rfq_supplier', function (Blueprint $table) {
            $table->id();
            $table->foreignId('rfq_id')->constrained()->cascadeOnDelete();
            $table->foreignId('supplier_id')->constrained()->cascadeOnDelete();
            $table->string('status', 20)->default('invited');
            $table->timestamp('viewed_at')->nullable();
            $table->timestamp('responded_at')->nullable();
            $table->timestamps();
            $table->unique(['rfq_id', 'supplier_id']);
        });

        Schema::create('quotations', function (Blueprint $table) {
            $table->id();
            $table->foreignId('rfq_id')->constrained()->cascadeOnDelete();
            $table->foreignId('supplier_id')->constrained()->cascadeOnDelete();
            $table->foreignId('submitted_by')->constrained('users');
            $table->string('status', 20)->default('submitted');
            $table->decimal('subtotal', 14, 2);
            $table->decimal('tax_rate', 5, 2);
            $table->decimal('tax', 14, 2);
            $table->decimal('total', 14, 2);
            $table->unsignedSmallInteger('delivery_days');
            $table->string('payment_terms', 120);
            $table->date('valid_until');
            $table->text('notes')->nullable();
            $table->timestamps();
            $table->unique(['rfq_id', 'supplier_id']);
        });

        Schema::create('quotation_items', function (Blueprint $table) {
            $table->id();
            $table->foreignId('quotation_id')->constrained()->cascadeOnDelete();
            $table->foreignId('purchase_request_item_id')->constrained()->cascadeOnDelete();
            $table->decimal('quantity', 12, 2);
            $table->decimal('unit_price', 14, 2);
            $table->string('notes', 200)->nullable();
        });

        Schema::table('rfqs', function (Blueprint $table) {
            $table->foreign('awarded_quotation_id')->references('id')->on('quotations')->nullOnDelete();
        });
    }

    public function down(): void
    {
        Schema::table('rfqs', fn (Blueprint $t) => $t->dropForeign(['awarded_quotation_id']));
        Schema::dropIfExists('quotation_items');
        Schema::dropIfExists('quotations');
        Schema::dropIfExists('rfq_supplier');
        Schema::dropIfExists('rfqs');
    }
};
