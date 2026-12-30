<?php

namespace App\Modules\OnlineOrdering\Tests;

use App\Enums\OrderStatus;
use App\Modules\Order\Models\Order;

class PendingOrderExpiryTest extends OnlineOrderingTestCase
{
    public function test_expire_pending_orders_command_restores_stock_only_for_stale_pending(): void
    {
        $staleOrder = Order::create([
            'order_code' => 'TRX-STALE-001',
            'customer_name' => 'Stale Guest',
            'user_id' => $this->cashier->id,
            'subtotal' => 20000,
            'tax_rate' => 0.1,
            'tax' => 2000,
            'grand_total' => 22000,
            'status' => OrderStatus::PENDING,
            'table_number' => 1,
            'payment_method' => 'transfer',
            'payment_provider' => 'midtrans',
            'payment_amount' => 22000,
            'change_amount' => 0,
            'discount' => 0,
        ]);
        $staleOrder->orderItems()->create([
            'item_id' => $this->item->id,
            'quantity' => 2,
            'price' => 20000,
            'tax' => 2000,
            'total_price' => 44000,
        ]);
        $staleOrder->forceFill(['created_at' => now()->subMinutes(30)])->saveQuietly();

        $freshOrder = Order::create([
            'order_code' => 'TRX-FRESH-001',
            'customer_name' => 'Fresh Guest',
            'user_id' => $this->cashier->id,
            'subtotal' => 20000,
            'tax_rate' => 0.1,
            'tax' => 2000,
            'grand_total' => 22000,
            'status' => OrderStatus::PENDING,
            'table_number' => 2,
            'payment_method' => 'transfer',
            'payment_provider' => 'midtrans',
            'payment_amount' => 22000,
            'change_amount' => 0,
            'discount' => 0,
        ]);

        $this->artisan('orders:expire-pending --minutes=15')
            ->assertSuccessful();

        $this->assertEquals(OrderStatus::EXPIRE, $staleOrder->fresh()->status);
        $this->assertEquals(OrderStatus::PENDING, $freshOrder->fresh()->status);
        $this->assertEquals(12, $this->item->fresh()->stock);
    }
}
