<?php

namespace App\Modules\CashManagement\Tests;

use App\Enums\PermissionName;
use App\Models\Role;
use App\Models\User;
use App\Modules\CashManagement\Models\CashShift;
use App\Modules\CashManagement\Services\CashDrawerService;
use App\Modules\Order\Models\Order;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Validation\ValidationException;
use Spatie\Permission\Models\Permission;
use Tests\TestCase;

class CashDrawerTest extends TestCase
{
    use RefreshDatabase;

    private User $cashier;

    protected function setUp(): void
    {
        parent::setUp();

        foreach ([
            PermissionName::CASH_SHIFT_VIEW,
            PermissionName::CASH_SHIFT_OPEN,
            PermissionName::CASH_SHIFT_CLOSE,
            PermissionName::CASH_MOVEMENT_MANAGE,
        ] as $permission) {
            Permission::firstOrCreate(['name' => $permission->value]);
        }

        $role = Role::firstOrCreate(['name' => 'cashier']);
        $role->syncPermissions([
            PermissionName::CASH_SHIFT_VIEW->value,
            PermissionName::CASH_SHIFT_OPEN->value,
            PermissionName::CASH_SHIFT_CLOSE->value,
            PermissionName::CASH_MOVEMENT_MANAGE->value,
        ]);

        $this->cashier = User::factory()->create();
        $this->cashier->assignRole($role);
    }

    public function test_shift_closing_reconciles_opening_cash_sales_and_manual_movements(): void
    {
        $cashDrawer = app(CashDrawerService::class);
        $shift = $cashDrawer->openShift((int) $this->cashier->getKey(), 100000);

        $order = Order::create([
            'order_code' => 'TRX-CASH-CLOSE-001',
            'customer_name' => 'Cash Customer',
            'user_id' => $this->cashier->id,
            'cash_shift_id' => $shift->id,
            'subtotal' => 10000,
            'tax' => 1000,
            'grand_total' => 11000,
            'status' => 'settlement',
            'paid_at' => now(),
            'table_number' => 1,
            'payment_method' => 'cash',
            'payment_provider' => 'cash',
            'payment_amount' => 15000,
            'change_amount' => 4000,
            'discount' => 0,
        ]);

        $cashDrawer->recordCashSale($shift->id, $order->id, 11000, $this->cashier->id);
        $cashDrawer->recordCashSale($shift->id, $order->id, 11000, $this->cashier->id);
        $cashDrawer->recordManualMovement($this->cashier->id, 'pay_in', 50000, 'Tambah uang kecil');
        $cashDrawer->recordManualMovement($this->cashier->id, 'pay_out', 10000, 'Setor ke brankas');

        $closedShift = $cashDrawer->closeShift($shift->id, $this->cashier->id, 151000);

        $this->assertSame('closed', $closedShift->status);
        $this->assertSame('151000.00', $closedShift->expected_amount);
        $this->assertSame('0.00', $closedShift->variance);
        $this->assertDatabaseCount('cash_movements', 3);
        $this->assertNull($cashDrawer->currentShift());
    }

    public function test_variance_requires_a_note_and_failed_close_keeps_shift_open(): void
    {
        $cashDrawer = app(CashDrawerService::class);
        $shift = $cashDrawer->openShift((int) $this->cashier->getKey(), 250000);

        try {
            $cashDrawer->closeShift($shift->id, $this->cashier->id, 240000);
            $this->fail('A closing variance without a note should be rejected.');
        } catch (ValidationException $exception) {
            $this->assertArrayHasKey('closing_note', $exception->errors());
        }

        $this->assertSame('open', $shift->fresh()->status);

        $closedShift = $cashDrawer->closeShift(
            $shift->id,
            $this->cashier->id,
            240000,
            'Uang kecil kurang setelah pergantian kasir',
        );

        $this->assertSame('-10000.00', $closedShift->variance);
        $this->assertSame('Uang kecil kurang setelah pergantian kasir', $closedShift->closing_note);
    }

    public function test_only_one_open_shift_can_exist_for_the_register(): void
    {
        $cashDrawer = app(CashDrawerService::class);
        $cashDrawer->openShift((int) $this->cashier->getKey(), 0);

        try {
            $cashDrawer->openShift((int) $this->cashier->getKey(), 50000);
            $this->fail('A second active shift should be rejected.');
        } catch (ValidationException $exception) {
            $this->assertArrayHasKey('opening_amount', $exception->errors());
        }

        $this->assertSame(1, CashShift::query()->where('status', 'open')->count());
    }

    public function test_cash_register_page_is_permission_protected_and_available_to_cashier(): void
    {
        $this->actingAs($this->cashier)
            ->get(route('cash-register.index'))
            ->assertOk()
            ->assertInertia(fn ($page) => $page
                ->component('CashManagement::Index')
                ->where('register.name', 'Register Utama')
                ->where('currentShift', null)
                ->where('dailySummary.closedShifts', 0)
            );
    }

    public function test_daily_summary_aggregates_closed_shifts_without_counting_opening_float_as_sales(): void
    {
        $cashDrawer = app(CashDrawerService::class);
        $shift = $cashDrawer->openShift((int) $this->cashier->getKey(), 300000);
        $cashDrawer->recordManualMovement($this->cashier->id, 'pay_in', 20000, 'Uang kecil');
        $cashDrawer->closeShift($shift->id, $this->cashier->id, 320000);

        $this->actingAs($this->cashier)
            ->get(route('cash-register.index'))
            ->assertInertia(fn ($page) => $page
                ->where('dailySummary.closedShifts', 1)
                ->where('dailySummary.cashSales', 0)
                ->where('dailySummary.cashIn', 20000)
                ->where('dailySummary.cashOver', 0)
                ->where('dailySummary.cashShort', 0)
            );
    }
}
