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
use Midtrans\Notification;
use Tests\TestCase;

class MidtransWebhookTest extends TestCase
{
    use RefreshDatabase;

    private Order $order;

    private Item $item;

    protected function setUp(): void
    {
        parent::setUp();

        $role = Role::create(['name' => 'cashier']);
        $user = User::factory()->create();
        $user->assignRole($role);

        DB::table('categories')->insert([
            ['id' => 1, 'cat_name' => 'food', 'created_at' => now(), 'updated_at' => now()],
        ]);

        $this->item = Item::factory()->create([
            'category_id' => 1,
            'price' => 10000,
            'stock' => 10,
            'is_active' => true,
        ]);

        $this->order = Order::create([
            'order_code' => 'TRX-TEST-001',
            'customer_name' => 'Webhook Customer',
            'user_id' => $user->id,
            'subtotal' => 10000,
            'tax' => 1000,
            'grand_total' => 11000,
            'status' => OrderStatus::PENDING,
            'table_number' => 1,
            'payment_method' => 'transfer',
            'payment_amount' => 11000,
            'change_amount' => 0,
            'discount' => 0,
        ]);

        $this->order->orderItems()->create([
            'item_id' => $this->item->id,
            'quantity' => 2,
            'price' => 10000,
            'tax' => 1000,
            'total_price' => 11000,
        ]);
    }

    private function mockNotification(string $orderId, string $status, ?string $fraud = null, ?string $txId = 'midtrans-tx-001'): void
    {
        $this->mock(MidtransService::class, function ($mock) use ($orderId, $status, $fraud, $txId) {
            $notification = \Mockery::mock(Notification::class);
            $notification->order_id = $orderId;
            $notification->transaction_status = $status;
            $notification->fraud_status = $fraud;
            $notification->transaction_id = $txId;

            $mock->shouldReceive('handleNotification')->andReturn($notification);
        });
    }

    public function test_webhook_updates_order_to_settlement(): void
    {
        $this->mockNotification('TRX-TEST-001', 'settlement', 'accept', 'midtrans-tx-001');

        $response = $this->postJson('/api/webhook/midtrans', []);

        $response->assertStatus(200);
        $response->assertJson(['message' => 'Webhook processed']);

        $this->order->refresh();
        $this->assertEquals(OrderStatus::SETTLEMENT, $this->order->status);
        $this->assertEquals('midtrans-tx-001', $this->order->midtrans_transaction_id);
    }

    public function test_webhook_updates_order_to_cancel_and_restores_stock_once(): void
    {
        $this->mockNotification('TRX-TEST-001', 'cancel', null, 'midtrans-tx-002');

        $this->postJson('/api/webhook/midtrans', [])
            ->assertStatus(200)
            ->assertJson(['message' => 'Webhook processed']);

        $this->assertEquals(OrderStatus::CANCEL, $this->order->fresh()->status);
        $this->assertEquals(12, $this->item->fresh()->stock);

        // Duplicate cancel notification must not restore stock again.
        $this->postJson('/api/webhook/midtrans', [])
            ->assertStatus(200)
            ->assertJson(['message' => 'Already cancelled']);

        $this->assertEquals(12, $this->item->fresh()->stock);
    }

    public function test_webhook_returns_404_if_order_not_found(): void
    {
        $this->mockNotification('UNKNOWN-TRX', 'settlement');

        $this->postJson('/api/webhook/midtrans', [])
            ->assertStatus(404)
            ->assertJson(['message' => 'Order not found']);
    }

    public function test_webhook_ignores_already_settled_cooked_and_served_orders(): void
    {
        $this->mockNotification('TRX-TEST-001', 'cancel');

        foreach ([OrderStatus::SETTLEMENT, OrderStatus::COOKED, OrderStatus::SERVED] as $status) {
            $this->order->update(['status' => $status]);

            $this->postJson('/api/webhook/midtrans', [])
                ->assertStatus(200)
                ->assertJson(['message' => 'Already settled']);

            $this->assertEquals($status, $this->order->fresh()->status);
            $this->assertEquals(10, $this->item->fresh()->stock);
        }
    }
}
