<?php

namespace App\Modules\Payment\Tests;

use App\Enums\OrderStatus;
use App\Events\OrderPaid;
use App\Events\OrderStatusChanged;
use App\Models\Role;
use App\Models\User;
use App\Modules\Catalog\Models\Item;
use App\Modules\Order\Models\Order;
use App\Modules\Settings\Services\SettingService;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Event;
use Tests\TestCase;

class MidtransWebhookTest extends TestCase
{
    use RefreshDatabase;

    private Order $order;

    private Item $item;

    private string $serverKey = 'SB-Mid-server-test-key-1234';

    protected function setUp(): void
    {
        parent::setUp();

        app(SettingService::class)->set('payment', 'payment.midtrans.server_key', $this->serverKey);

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
            'payment_provider' => 'midtrans',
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

    /**
     * @return array<string, string>
     */
    private function buildMidtransPayload(
        string $orderId,
        string $transactionStatus,
        ?string $fraudStatus = 'accept',
        string $transactionId = 'midtrans-tx-001',
        string $statusCode = '200',
        string $grossAmount = '11000.00',
    ): array {
        $signature = hash('sha512', $orderId.$statusCode.$grossAmount.$this->serverKey);

        return [
            'order_id' => $orderId,
            'transaction_status' => $transactionStatus,
            'fraud_status' => $fraudStatus ?? '',
            'transaction_id' => $transactionId,
            'status_code' => $statusCode,
            'gross_amount' => $grossAmount,
            'signature_key' => $signature,
        ];
    }

    public function test_generic_webhook_updates_order_to_settlement(): void
    {
        Event::fake([OrderPaid::class, OrderStatusChanged::class]);
        $payload = $this->buildMidtransPayload('TRX-TEST-001', 'settlement');

        $this->postJson('/api/webhooks/payment/midtrans', $payload)
            ->assertStatus(200)
            ->assertJson(['message' => 'Webhook processed']);

        $this->order->refresh();
        $this->assertEquals(OrderStatus::SETTLEMENT, $this->order->status);
        $this->assertEquals('midtrans-tx-001', $this->order->payment_reference);
        $this->assertEquals('midtrans-tx-001', $this->order->midtrans_transaction_id);
        Event::assertDispatched(OrderPaid::class, fn (OrderPaid $event): bool => $event->orderId === $this->order->id);
        Event::assertDispatched(
            OrderStatusChanged::class,
            fn (OrderStatusChanged $event): bool => $event->orderId === $this->order->id
                && $event->previousStatus === OrderStatus::PENDING
                && $event->currentStatus === OrderStatus::SETTLEMENT,
        );
    }

    public function test_legacy_webhook_route_updates_order_to_cancel_and_restores_stock_once(): void
    {
        Event::fake([OrderPaid::class, OrderStatusChanged::class]);
        $payload = $this->buildMidtransPayload('TRX-TEST-001', 'cancel', null, 'midtrans-tx-002');

        $this->postJson('/api/webhook/midtrans', $payload)
            ->assertStatus(200)
            ->assertJson(['message' => 'Webhook processed']);

        $this->assertEquals(OrderStatus::CANCEL, $this->order->fresh()->status);
        $this->assertEquals(12, $this->item->fresh()->stock);

        $this->postJson('/api/webhook/midtrans', $payload)
            ->assertStatus(200)
            ->assertJson(['message' => 'Already cancelled']);

        $this->assertEquals(12, $this->item->fresh()->stock);
        Event::assertNotDispatched(OrderPaid::class);
        Event::assertDispatchedTimes(OrderStatusChanged::class, 1);
    }

    public function test_webhook_rejects_invalid_signature(): void
    {
        $payload = $this->buildMidtransPayload('TRX-TEST-001', 'settlement');
        $payload['signature_key'] = 'invalid-signature';

        $this->postJson('/api/webhooks/payment/midtrans', $payload)
            ->assertStatus(403)
            ->assertJson(['message' => 'Invalid signature']);
    }

    public function test_webhook_rejects_payload_without_signature_fields(): void
    {
        $this->postJson('/api/webhooks/payment/midtrans', [
            'order_id' => 'TRX-TEST-001',
            'transaction_status' => 'settlement',
        ])->assertStatus(403)
            ->assertJson(['message' => 'Invalid signature']);

        $this->assertEquals(OrderStatus::PENDING, $this->order->fresh()->status);
        $this->assertSame(10, $this->item->fresh()->stock);
    }

    public function test_webhook_uses_separate_signature_secret_key_when_configured(): void
    {
        $separateSignatureKey = 'Mid-separate-signature-secret-9999';
        app(SettingService::class)->set('payment', 'payment.midtrans.signature_key', $separateSignatureKey);

        $orderCode = 'payment_notif_test_G244124965_sepkey';
        $statusCode = '200';
        $grossAmount = '11000.00';

        // Signed with server_key must be rejected when separate signature_key is set.
        $serverSigned = $this->buildMidtransPayload($orderCode, 'settlement', 'accept', 'tx-sep-1', $statusCode, $grossAmount);
        $this->postJson('/api/webhooks/payment/midtrans', $serverSigned)
            ->assertStatus(403)
            ->assertJson(['message' => 'Invalid signature']);

        // Signed with separate signature_key must succeed.
        $signatureSigned = [
            ...$serverSigned,
            'signature_key' => hash('sha512', $orderCode.$statusCode.$grossAmount.$separateSignatureKey),
        ];

        $this->postJson('/api/webhooks/payment/midtrans', $signatureSigned)
            ->assertOk()
            ->assertJson(['message' => 'Test notification verified']);
    }

    public function test_webhook_returns_404_for_unknown_provider(): void
    {
        $this->postJson('/api/webhooks/payment/unknown-gateway', [])
            ->assertStatus(404)
            ->assertJson(['message' => 'Unknown payment provider']);
    }

    public function test_webhook_returns_404_if_order_not_found(): void
    {
        $payload = $this->buildMidtransPayload('UNKNOWN-TRX', 'settlement');

        $this->postJson('/api/webhooks/payment/midtrans', $payload)
            ->assertStatus(404)
            ->assertJson(['message' => 'Order not found']);
    }

    public function test_webhook_acknowledges_midtrans_test_notification_with_valid_signature(): void
    {
        $payload = $this->buildMidtransPayload('payment_notif_test_G123456_abc123', 'settlement');

        $this->postJson('/api/webhooks/payment/midtrans', $payload)
            ->assertOk()
            ->assertJson(['message' => 'Test notification verified']);
    }

    public function test_webhook_rejects_midtrans_test_notification_with_invalid_signature(): void
    {
        $payload = $this->buildMidtransPayload('payment_notif_test_G123456_abc123', 'settlement');
        $payload['signature_key'] = 'invalid-signature';

        $this->postJson('/api/webhooks/payment/midtrans', $payload)
            ->assertStatus(403)
            ->assertJson(['message' => 'Invalid signature']);
    }

    public function test_webhook_ignores_already_settled_cooked_and_served_orders(): void
    {
        $payload = $this->buildMidtransPayload('TRX-TEST-001', 'cancel');

        foreach ([OrderStatus::SETTLEMENT, OrderStatus::COOKED, OrderStatus::SERVED] as $status) {
            $this->order->update(['status' => $status]);

            $this->postJson('/api/webhooks/payment/midtrans', $payload)
                ->assertStatus(200)
                ->assertJson(['message' => 'Already settled']);

            $this->assertEquals($status, $this->order->fresh()->status);
            $this->assertEquals(10, $this->item->fresh()->stock);
        }
    }
}
