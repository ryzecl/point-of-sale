<?php

namespace App\Modules\Reporting\Tests;

use App\Enums\OrderStatus;
use App\Models\User;
use App\Modules\Order\Models\Order;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Spatie\Permission\Models\Permission;
use Tests\TestCase;

class DashboardTest extends TestCase
{
    use RefreshDatabase;

    public function test_guests_are_redirected_to_the_login_page(): void
    {
        $this->get(route('dashboard'))
            ->assertRedirect(route('login'));
    }

    public function test_authenticated_users_can_visit_the_dashboard(): void
    {
        $user = User::factory()->create();
        $permission = Permission::create(['name' => 'dashboard.view']);
        $user->givePermissionTo($permission);

        $this->actingAs($user)
            ->get(route('dashboard'))
            ->assertOk()
            ->assertInertia(fn ($page) => $page->component('Reporting::dashboard/Index'));
    }

    public function test_dashboard_stats_exclude_pending_and_cancelled_orders(): void
    {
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

        $this->actingAs($user)
            ->get(route('dashboard'))
            ->assertOk()
            ->assertInertia(fn ($page) => $page
                ->where('stats.todayRevenue', 11000)
                ->where('stats.thisMonthRevenue', 11000)
                ->where('stats.totalOrdersToday', 1)
            );
    }

    public function test_chart_data_endpoint_returns_valid_slots_for_all_supported_periods_on_sqlite(): void
    {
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

        $this->assertGreaterThanOrEqual(28, count($monthly->json('trendData')));
    }
}
