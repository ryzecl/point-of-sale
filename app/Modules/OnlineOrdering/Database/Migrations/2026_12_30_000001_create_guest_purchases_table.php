<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('guest_purchases', function (Blueprint $table): void {
            $table->id();
            $table->unsignedBigInteger('order_id')->unique();
            $table->uuid('public_id')->unique();
            $table->text('email');
            $table->char('email_key', 64);
            $table->timestamp('verified_at')->nullable();
            $table->timestamps();
            $table->index(['email_key', 'verified_at']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('guest_purchases');
    }
};
