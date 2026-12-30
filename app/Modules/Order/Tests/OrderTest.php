<?php

namespace App\Modules\Order\Tests;

use App\Contracts\PaymentGateway;
use App\DTOs\Payment\PaymentCheckoutResult;
use App\Enums\OrderStatus;
use App\Enums\PaymentFlow;
use App\Events\OrderPaid;
use App\Events\OrderPlaced;
use App\Events\OrderStatusChanged;
use App\Models\Role;
use App\Models\User;
use App\Modules\CashManagement\Services\CashDrawerService;
use App\Modules\Catalog\Models\Item;
use App\Modules\Order\Models\Order;
use App\Modules\Settings\Services\SettingService;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Event;
use Illuminate\Support\Facades\Storage;
use Mockery\MockInterface;
use Spatie\Permission\Models\Permission;
use Tests\TestCase;

class OrderTest extends TestCase
{
    use RefreshDatabase;

    private User $cashier;

    private Item $item;

    protected function setUp(): void
    {
        parent::setUp();

        $role = Role::create(['name' => 'cashier']);
        $permission = Permission::create(['name' => 'pos.access']);
        $orderAccess = Permission::create(['name' => 'order.access']);
        $role->givePermissionTo([$permission, $orderAccess]);

        $this->cashier = User::factory()->create();
        $this->cashier->assignRole($role);
        app(CashDrawerService::class)->openShift((int) $this->cashier->getKey(), 0);

        DB::table('categories')->insert([
            ['id' => 1, 'cat_name' => 'food', 'created_at' => now(), 'updated_at' => now()],
            ['id' => 2, 'cat_name' => 'drink', 'created_at' => now(), 'updated_at' => now()],
            ['id' => 3, 'cat_name' => 'snack', 'created_at' => now(), 'updated_at' => now()],
            ['id' => 4, 'cat_name' => 'other', 'created_at' => now(), 'updated_at' => now()],
        ]);

        $this->item = Item::factory()->create([
            'category_id' => 1,
            'price' => 10000,
            'stock' => 50,
            'is_active' => true,
        ]);
    }

    public function test_cashier_can_create_cash_order(): void
    {
        $response = $this->actingAs($this->cashier)->post(route('cashier.store'), [
            'cart' => [
                ['id' => $this->item->id, 'quantity' => 2],
            ],
            'tableNumber' => 5,
            'paymentMethod' => 'cash',
            'paymentAmount' => 30000,
            'customerName' => 'Test Customer',
            'note' => 'Testing cash',
        ]);

        $response->assertRedirect();
        $response->assertSessionHas('orderSuccess');

        $this->assertDatabaseHas('orders', [
            'payment_method' => 'cash',
            'payment_provider' => 'cash',
            'status' => OrderStatus::SETTLEMENT->value,
            'table_number' => 5,
            'tax_rate' => 0.1,
            'grand_total' => 22000,
        ]);

        $this->assertEquals(48, $this->item->fresh()->stock);
        $this->assertDatabaseHas('cash_movements', [
            'type' => 'sale',
            'amount' => 22000,
        ]);
    }

    public function test_cash_order_requires_open_shift_and_does_not_reserve_stock_without_one(): void
    {
        $cashDrawer = app(CashDrawerService::class);
        $shift = $cashDrawer->currentShift();
        $cashDrawer->closeShift(
            (int) $shift->getKey(),
            (int) $this->cashier->getKey(),
            0,
        );

        $this->actingAs($this->cashier)->post(route('cashier.store'), [
            'cart' => [['id' => $this->item->id, 'quantity' => 2]],
            'tableNumber' => 1,
            'paymentMethod' => 'cash',
            'paymentAmount' => 22000,
            'customerName' => 'No Shift Customer',
        ])->assertSessionHasErrors('paymentMethod');

        $this->assertSame(50, $this->item->fresh()->stock);
        $this->assertDatabaseCount('orders', 0);
    }

    public function test_cashier_can_create_transfer_order_and_receive_snap_token(): void
    {
        $this->mock(PaymentGateway::class, function (MockInterface $mock): void {
            $mock->shouldReceive('getDefaultDriver')->andReturn('midtrans');
            $mock->shouldReceive('getClientConfig')->andReturn(['configured' => true]);
            $mock->shouldReceive('createPayment')
                ->once()
                ->andReturn(new PaymentCheckoutResult(
                    provider: 'midtrans',
                    flow: PaymentFlow::SNAP_POPUP,
                    snapToken: 'fake-snap-token-123',
                ));
        });

        $response = $this->actingAs($this->cashier)->post(route('cashier.store'), [
            'cart' => [
                ['id' => $this->item->id, 'quantity' => 1],
            ],
            'tableNumber' => 10,
            'paymentMethod' => 'transfer',
            'paymentAmount' => 11000,
            'customerName' => 'Test Customer',
            'note' => 'Testing transfer',
        ]);

        $response->assertRedirect();
        $response->assertSessionHas('orderSuccess');

        $orderSuccess = session('orderSuccess');
        $this->assertEquals('fake-snap-token-123', $orderSuccess['snapToken']);

        $this->assertDatabaseHas('orders', [
            'payment_method' => 'transfer',
            'payment_provider' => 'midtrans',
            'status' => OrderStatus::PENDING->value,
            'snap_token' => 'fake-snap-token-123',
        ]);
    }

    public function test_cashier_can_create_order_with_manual_qris_gateway(): void
    {
        Storage::fake('public');
        Storage::disk('public')->put('settings/qris/store.png', 'qris-image');

        $settings = app(SettingService::class);
        $settings->set('payment', 'payment.active_provider', 'manual_qris');
        $settings->set('payment', 'payment.manual_qris.image_path', 'settings/qris/store.png');
        $settings->set('payment', 'payment.manual_qris.instructions', 'Scan counter QRIS.');

        $response = $this->actingAs($this->cashier)->post(route('cashier.store'), [
            'cart' => [
                ['id' => $this->item->id, 'quantity' => 1],
            ],
            'tableNumber' => 2,
            'paymentMethod' => 'transfer',
            'paymentAmount' => 11000,
            'customerName' => 'QRIS Customer',
        ]);

        $response->assertRedirect();
        $response->assertSessionHas('orderSuccess');

        $orderSuccess = session('orderSuccess');
        $this->assertEquals('qr_display', $orderSuccess['paymentCheckout']['flow']);

        $this->assertDatabaseHas('orders', [
            'payment_method' => 'transfer',
            'payment_provider' => 'manual_qris',
            'status' => OrderStatus::PENDING->value,
        ]);
    }

    public function test_unconfigured_manual_qris_is_rejected_before_stock_is_reserved(): void
    {
        app(SettingService::class)->set('payment', 'payment.active_provider', 'manual_qris');

        $this->actingAs($this->cashier)->post(route('cashier.store'), [
            'cart' => [['id' => $this->item->id, 'quantity' => 1]],
            'tableNumber' => 2,
            'paymentMethod' => 'transfer',
            'paymentAmount' => 11000,
            'customerName' => 'QRIS Customer',
        ])->assertSessionHasErrors('paymentMethod');

        $this->assertSame(50, $this->item->fresh()->stock);
        $this->assertDatabaseCount('orders', 0);
    }

    public function test_dynamic_tax_rate_and_optional_table_number_are_applied(): void
    {
        $settings = app(SettingService::class);
        $settings->setMany('tax_order', [
            'tax.enabled' => true,
            'tax.rate' => 11,
            'tax.label' => 'PPN',
            'order.prefix' => 'INV',
            'order.require_table_number' => false,
        ]);

        $response = $this->actingAs($this->cashier)->post(route('cashier.store'), [
            'cart' => [
                ['id' => $this->item->id, 'quantity' => 1],
            ],
            'tableNumber' => null,
            'paymentMethod' => 'cash',
            'paymentAmount' => 12000,
            'customerName' => 'Takeaway Customer',
        ]);

        $response->assertRedirect();

        $order = Order::firstOrFail();
        $this->assertStringStartsWith('INV-', $order->order_code);
        $this->assertEquals(0.11, (float) $order->tax_rate);
        $this->assertEquals(1100, (float) $order->tax);
        $this->assertEquals(11100, (float) $order->grand_total);
        $this->assertEquals(0, $order->table_number);
    }

    public function test_order_creation_fails_if_stock_is_insufficient(): void
    {
        $response = $this->actingAs($this->cashier)->post(route('cashier.store'), [
            'cart' => [
                ['id' => $this->item->id, 'quantity' => 100],
            ],
            'tableNumber' => 12,
            'paymentMethod' => 'cash',
            'paymentAmount' => 1000000,
            'customerName' => 'Test Customer',
        ]);

        $response->assertSessionHasErrors('message');
        $this->assertEquals(50, $this->item->fresh()->stock);
    }

    public function test_cash_order_fails_if_payment_amount_is_insufficient(): void
    {
        $response = $this->actingAs($this->cashier)->post(route('cashier.store'), [
            'cart' => [
                ['id' => $this->item->id, 'quantity' => 2],
            ],
            'tableNumber' => 3,
            'paymentMethod' => 'cash',
            'paymentAmount' => 10000,
            'customerName' => 'Short Pay Customer',
        ]);

        $response->assertSessionHasErrors('paymentAmount');
        $this->assertEquals(50, $this->item->fresh()->stock);
        $this->assertDatabaseCount('orders', 0);
    }

    public function test_order_creation_fails_for_inactive_item(): void
    {
        $inactiveItem = Item::factory()->create([
            'category_id' => 1,
            'price' => 10000,
            'stock' => 20,
            'is_active' => false,
        ]);

        $response = $this->actingAs($this->cashier)->post(route('cashier.store'), [
            'cart' => [
                ['id' => $inactiveItem->id, 'quantity' => 1],
            ],
            'tableNumber' => 4,
            'paymentMethod' => 'cash',
            'paymentAmount' => 20000,
            'customerName' => 'Test Customer',
        ]);

        $response->assertSessionHasErrors('cart.0.id');
        $this->assertDatabaseCount('orders', 0);
    }

    public function test_transfer_order_restores_stock_when_gateway_fails(): void
    {
        Event::fake([OrderPlaced::class, OrderPaid::class, OrderStatusChanged::class]);

        $this->mock(PaymentGateway::class, function (MockInterface $mock): void {
            $mock->shouldReceive('getDefaultDriver')->andReturn('midtrans');
            $mock->shouldReceive('getClientConfig')->andReturn(['configured' => true]);
            $mock->shouldReceive('createPayment')
                ->once()
                ->andThrow(new \RuntimeException('Gateway down'));
        });

        $response = $this->actingAs($this->cashier)->post(route('cashier.store'), [
            'cart' => [
                ['id' => $this->item->id, 'quantity' => 3],
            ],
            'tableNumber' => 7,
            'paymentMethod' => 'transfer',
            'paymentAmount' => 33000,
            'customerName' => 'Test Customer',
        ]);

        $response->assertSessionHasErrors('message');
        $this->assertEquals(50, $this->item->fresh()->stock);
        $this->assertDatabaseHas('orders', [
            'status' => OrderStatus::CANCEL->value,
        ]);

        Event::assertNotDispatched(OrderPlaced::class);
        Event::assertNotDispatched(OrderPaid::class);
        Event::assertNotDispatched(OrderStatusChanged::class);
    }

    public function test_role_based_order_status_transitions(): void
    {
        $orderAccess = Permission::firstOrCreate(['name' => 'order.access']);
        $adminRole = Role::firstOrCreate(['name' => 'admin']);
        $adminRole->givePermissionTo($orderAccess);
        $chefRole = Role::firstOrCreate(['name' => 'chef']);
        $chefRole->givePermissionTo($orderAccess);
        $superAdminRole = Role::firstOrCreate(['name' => 'super_admin']);

        $admin = User::factory()->create();
        $admin->assignRole($adminRole);

        $chef = User::factory()->create();
        $chef->assignRole($chefRole);

        $superAdmin = User::factory()->create();
        $superAdmin->assignRole($superAdminRole);

        $order = Order::create([
            'order_code' => 'TRX-ROLE-001',
            'customer_name' => 'Role Test',
            'user_id' => $this->cashier->id,
            'subtotal' => 10000,
            'tax' => 1000,
            'grand_total' => 11000,
            'status' => OrderStatus::PENDING,
            'table_number' => 1,
            'payment_method' => 'cash',
            'payment_amount' => 11000,
            'change_amount' => 0,
            'discount' => 0,
        ]);

        $this->actingAs($this->cashier)->post(route('orders.updateStatus', $order))->assertRedirect();
        $this->assertEquals(OrderStatus::SETTLEMENT, $order->fresh()->status);

        $this->actingAs($this->cashier)->post(route('orders.updateStatus', $order))->assertSessionHas('error');
        $this->assertEquals(OrderStatus::SETTLEMENT, $order->fresh()->status);

        $this->actingAs($chef)->post(route('orders.updateStatus', $order))->assertRedirect();
        $this->assertEquals(OrderStatus::COOKED, $order->fresh()->status);

        $this->actingAs($admin)->post(route('orders.updateStatus', $order))->assertRedirect();
        $this->assertEquals(OrderStatus::SERVED, $order->fresh()->status);

        $adminOrder = Order::create([
            'order_code' => 'TRX-ROLE-002',
            'customer_name' => 'Admin Flow',
            'user_id' => $admin->id,
            'subtotal' => 10000,
            'tax' => 1000,
            'grand_total' => 11000,
            'status' => OrderStatus::SETTLEMENT,
            'table_number' => 2,
            'payment_method' => 'cash',
            'payment_amount' => 11000,
            'change_amount' => 0,
            'discount' => 0,
        ]);

        $this->actingAs($superAdmin)->post(route('orders.updateStatus', $adminOrder))->assertRedirect();
        $this->assertEquals(OrderStatus::COOKED, $adminOrder->fresh()->status);
    }

    public function test_order_stats_remain_faceted_when_filtering_by_status(): void
    {
        foreach ([
            'TRX-STAT-1' => OrderStatus::PENDING,
            'TRX-STAT-2' => OrderStatus::SETTLEMENT,
            'TRX-STAT-3' => OrderStatus::SERVED,
        ] as $code => $status) {
            Order::create([
                'order_code' => $code,
                'customer_name' => 'Faceted Customer',
                'user_id' => $this->cashier->id,
                'subtotal' => 10000,
                'tax_rate' => 0.1,
                'tax' => 1000,
                'grand_total' => 11000,
                'status' => $status,
                'table_number' => 1,
                'payment_method' => 'cash',
                'payment_provider' => 'cash',
                'payment_amount' => 11000,
                'change_amount' => 0,
                'discount' => 0,
            ]);
        }

        $this->actingAs($this->cashier)
            ->get('/orders?status=settlement')
            ->assertOk()
            ->assertInertia(fn ($page) => $page
                ->where('stats.total', 3)
                ->where('stats.pending', 1)
                ->where('stats.settlement', 1)
                ->where('stats.served', 1)
                ->has('orders.data', 1)
            );
    }

    public function test_domain_events_dispatch_on_cashier_cash_order(): void
    {
        Event::fake([OrderPlaced::class, OrderPaid::class, OrderStatusChanged::class]);

        $this->actingAs($this->cashier)->post(route('cashier.store'), [
            'cart' => [['id' => $this->item->id, 'quantity' => 1]],
            'tableNumber' => 3,
            'paymentMethod' => 'cash',
            'paymentAmount' => 15000,
            'customerName' => 'Cash Event Guest',
        ])->assertRedirect();

        Event::assertDispatched(OrderPlaced::class, fn (OrderPlaced $event): bool => $event->source === 'cashier' && $event->status === OrderStatus::SETTLEMENT);
        Event::assertDispatched(OrderPaid::class, 1);
    }
}
