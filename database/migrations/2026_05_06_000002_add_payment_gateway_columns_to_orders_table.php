<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('orders', function (Blueprint $table): void {
            $table->decimal('tax_rate', 5, 4)->default(0.1000)->after('subtotal');
            $table->string('payment_provider', 50)->nullable()->after('payment_method');
            $table->string('payment_reference', 255)->nullable()->after('payment_provider');
            $table->json('payment_payload')->nullable()->after('payment_reference');
        });
    }

    public function down(): void
    {
        Schema::table('orders', function (Blueprint $table): void {
            $table->dropColumn([
                'tax_rate',
                'payment_provider',
                'payment_reference',
                'payment_payload',
            ]);
        });
    }
};
