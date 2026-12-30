<?php

use App\Enums\OrderStatus;
use App\Models\Order;
use App\Models\User;
use Spatie\Permission\Models\Permission;

test('sales report works on sqlite and includes only paid orders', function () {
    $user = User::factory()->create();
    $permission = Permission::create(['name' => 'report.view']);
    $user->givePermissionTo($permission);

    $today = now()->format('Y-m-d');
    $baseOrder = [
        'customer_name' => 'Report Customer',
        'user_id' => $user->id,
        'discount' => 0,
        'subtotal' => 10000,
        'tax' => 1000,
        'grand_total' => 11000,
        'table_number' => 1,
        'payment_method' => 'cash',
        'payment_amount' => 11000,
        'change_amount' => 0,
    ];

    Order::create([...$baseOrder, 'order_code' => 'TRX-R-1', 'status' => OrderStatus::SETTLEMENT]);
    Order::create([...$baseOrder, 'order_code' => 'TRX-R-2', 'status' => OrderStatus::COOKED]);
    Order::create([...$baseOrder, 'order_code' => 'TRX-R-3', 'status' => OrderStatus::PENDING]);
    Order::create([...$baseOrder, 'order_code' => 'TRX-R-4', 'status' => OrderStatus::CANCEL]);

    $this->actingAs($user)
        ->get(route('reports.sales', ['start_date' => $today, 'end_date' => $today]))
        ->assertOk()
        ->assertInertia(fn ($page) => $page
            ->where('summary.totalTransactions', 2)
            ->where('summary.totalRevenue', 22000)
            ->has('orders.data', 2)
            ->has('orders.meta.links')
        );
});
