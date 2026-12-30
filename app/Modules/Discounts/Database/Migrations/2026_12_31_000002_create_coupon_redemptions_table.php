<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('coupon_redemptions', function (Blueprint $table) {
            $table->id();
            $table->foreignId('coupon_id')->constrained('coupons')->cascadeOnDelete();
            // Intentionally no SQL FK to orders to preserve strict cross-module isolation.
            $table->unsignedBigInteger('order_id');
            $table->string('order_code', 64)->nullable();
            $table->string('coupon_code', 64);
            $table->string('channel', 32)->default('cashier');
            $table->decimal('subtotal_amount', 12, 2);
            $table->decimal('discount_amount', 12, 2);
            $table->enum('status', ['reserved', 'confirmed', 'released'])->default('reserved');
            $table->timestamp('confirmed_at')->nullable();
            $table->timestamp('released_at')->nullable();
            $table->timestamps();

            $table->unique(['coupon_id', 'order_id']);
            $table->index(['order_id', 'status']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('coupon_redemptions');
    }
};
