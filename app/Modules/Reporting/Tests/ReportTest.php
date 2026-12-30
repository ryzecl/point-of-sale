<?php

namespace App\Modules\Reporting\Tests;

use App\Enums\OrderStatus;
use App\Models\User;
use App\Modules\Order\Models\Order;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Spatie\Permission\Models\Permission;
use Tests\TestCase;

class ReportTest extends TestCase
{
    use RefreshDatabase;

    public function test_sales_report_works_on_sqlite_and_includes_only_paid_orders(): void
    {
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
                ->component('Reporting::sales/Index')
                ->where('summary.totalTransactions', 2)
                ->where('summary.totalRevenue', 22000)
                ->has('orders.data', 2)
                ->has('orders.meta.links')
            );
    }

    public function test_sales_report_uses_payment_time_when_it_differs_from_order_creation(): void
    {
        $user = User::factory()->create();
        $user->givePermissionTo(Permission::create(['name' => 'report.view']));
        $paidAt = now()->subDay()->setTime(23, 58);

        Order::create([
            'order_code' => 'TRX-PAID-AT-001',
            'customer_name' => 'Late Settlement Customer',
            'user_id' => $user->id,
            'subtotal' => 10000,
            'tax' => 1000,
            'grand_total' => 11000,
            'status' => OrderStatus::SETTLEMENT,
            'paid_at' => $paidAt,
            'table_number' => 1,
            'payment_method' => 'transfer',
            'payment_provider' => 'midtrans',
            'payment_amount' => 11000,
            'change_amount' => 0,
            'discount' => 0,
        ]);

        $yesterday = $paidAt->format('Y-m-d');
        $today = now()->format('Y-m-d');

        $this->actingAs($user)
            ->get(route('reports.sales', ['start_date' => $yesterday, 'end_date' => $yesterday]))
            ->assertInertia(fn ($page) => $page->where('summary.totalTransactions', 1));

        $this->get(route('reports.sales', ['start_date' => $today, 'end_date' => $today]))
            ->assertInertia(fn ($page) => $page->where('summary.totalTransactions', 0));
    }
}
