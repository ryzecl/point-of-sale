<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        if (Schema::getConnection()->getDriverName() === 'mysql') {
            DB::statement("ALTER TABLE orders MODIFY status ENUM('pending', 'settlement', 'cancel', 'cooked', 'served', 'expire') NOT NULL DEFAULT 'pending'");
        } else {
            Schema::table('orders', function ($table): void {
                $table->string('status')->default('pending')->change();
            });
        }
    }

    public function down(): void
    {
        if (Schema::getConnection()->getDriverName() === 'mysql') {
            DB::statement("UPDATE orders SET status = 'cancel' WHERE status = 'expire'");
            DB::statement("ALTER TABLE orders MODIFY status ENUM('pending', 'settlement', 'cancel', 'cooked', 'served') NOT NULL DEFAULT 'pending'");
        }
    }
};
