<?php

use App\Enums\OrderStatus;
use App\Models\Order;
use App\Models\User;
use Spatie\Permission\Models\Permission;

test('guests are redirected to the login page', function () {
    $response = $this->get(route('dashboard'));
    $response->assertRedirect(route('login'));
});

test('authenticated users can visit the dashboard', function () {
    $user = User::factory()->create();
    $permission = Permission::create(['name' => 'dashboard.view']);
    $user->givePermissionTo($permission);

    $this->actingAs($user);

    $response = $this->get(route('dashboard'));
    $response->assertOk();
});

test('dashboard stats exclude pending and cancelled orders', function () {
    $user = User::factory()->create();
    $permission = Permission::create(['name' => 'dashboard.view']);
    $user->givePermissionTo($permission);

    $baseOrder = [
        'customer_name' => 'Customer',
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

    Order::create([...$baseOrder, 'order_code' => 'TRX-D-1', 'status' => OrderStatus::SETTLEMENT]);
    Order::create([...$baseOrder, 'order_code' => 'TRX-D-2', 'status' => OrderStatus::PENDING]);
    Order::create([...$baseOrder, 'order_code' => 'TRX-D-3', 'status' => OrderStatus::CANCEL]);

    $response = $this->actingAs($user)->get(route('dashboard'));
    $response->assertOk()
        ->assertInertia(fn ($page) => $page
            ->where('stats.todayRevenue', 11000)
            ->where('stats.thisMonthRevenue', 11000)
            ->where('stats.totalOrdersToday', 1)
        );
});

test('chart data endpoint returns valid slots for all supported periods on sqlite', function () {
    $user = User::factory()->create();
    $permission = Permission::create(['name' => 'dashboard.view']);
    $user->givePermissionTo($permission);

    Order::create([
        'order_code' => 'TRX-C-1',
        'customer_name' => 'Chart Customer',
        'user_id' => $user->id,
        'discount' => 0,
        'subtotal' => 20000,
        'tax' => 2000,
        'grand_total' => 22000,
        'status' => OrderStatus::SETTLEMENT,
        'table_number' => 2,
        'payment_method' => 'cash',
        'payment_amount' => 22000,
        'change_amount' => 0,
    ]);

    foreach (['daily' => 24, 'weekly' => 7, 'yearly' => 12] as $period => $expectedCount) {
        $this->actingAs($user)
            ->getJson(route('dashboard.chartData', ['period' => $period]))
            ->assertOk()
            ->assertJsonCount($expectedCount, 'trendData')
            ->assertJsonPath('summary.totalOrders', 1)
            ->assertJsonPath('summary.totalRevenue', 22000);
    }

    $monthly = $this->actingAs($user)
        ->getJson(route('dashboard.chartData', ['period' => 'monthly']))
        ->assertOk()
        ->assertJsonPath('summary.totalOrders', 1);

    expect(count($monthly->json('trendData')))->toBeGreaterThanOrEqual(28);
});
