<?php

namespace Tests\Feature;

use App\Enums\OrderStatus;
use App\Models\Item;
use App\Models\Order;
use App\Models\Role;
use App\Models\User;
use App\Services\MidtransService;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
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
            'status' => OrderStatus::SETTLEMENT->value,
            'table_number' => 5,
            'grand_total' => 22000,
        ]);

        $this->assertEquals(48, $this->item->fresh()->stock);
    }

    public function test_cashier_can_create_transfer_order_and_receive_snap_token(): void
    {
        $this->mock(MidtransService::class, function (MockInterface $mock) {
            $mock->shouldReceive('createSnapToken')
                ->once()
                ->andReturn('fake-snap-token-123');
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
            'status' => OrderStatus::PENDING->value,
            'snap_token' => 'fake-snap-token-123',
        ]);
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

    public function test_transfer_order_restores_stock_when_midtrans_fails(): void
    {
        $this->mock(MidtransService::class, function (MockInterface $mock) {
            $mock->shouldReceive('createSnapToken')
                ->once()
                ->andThrow(new \RuntimeException('Midtrans down'));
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

        // Cashier can settle pending order, cannot cook it.
        $this->actingAs($this->cashier)->post(route('orders.updateStatus', $order))->assertRedirect();
        $this->assertEquals(OrderStatus::SETTLEMENT, $order->fresh()->status);

        $this->actingAs($this->cashier)->post(route('orders.updateStatus', $order))->assertSessionHas('error');
        $this->assertEquals(OrderStatus::SETTLEMENT, $order->fresh()->status);

        // Chef can advance settlement -> cooked.
        $this->actingAs($chef)->post(route('orders.updateStatus', $order))->assertRedirect();
        $this->assertEquals(OrderStatus::COOKED, $order->fresh()->status);

        // Admin/super_admin can advance cooked -> served (and any earlier step).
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
}
