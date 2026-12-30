<?php

namespace App\Modules\Discounts\Tests;

use App\Contracts\PaymentGateway;
use App\DTOs\Payment\PaymentCheckoutResult;
use App\DTOs\Payment\PaymentOrderData;
use App\Enums\OrderStatus;
use App\Enums\PaymentFlow;
use App\Enums\PermissionName;
use App\Models\Role;
use App\Models\User;
use App\Modules\CashManagement\Services\CashDrawerService;
use App\Modules\Catalog\Models\Item;
use App\Modules\Discounts\Models\Coupon;
use App\Modules\Discounts\Models\CouponRedemption;
use App\Modules\Order\Models\Order;
use App\Modules\Order\Services\OrderService;
use App\Modules\Settings\Services\SettingService;
use App\Support\Modules\ModuleRegistry;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use Mockery\MockInterface;
use Spatie\Permission\Models\Permission;
use Tests\TestCase;

class DiscountCouponTest extends TestCase
{
    use RefreshDatabase;

    private User $admin;

    private User $cashier;

    private Item $item;

    protected function setUp(): void
    {
        parent::setUp();

        foreach ([
            PermissionName::DASHBOARD_VIEW->value,
            PermissionName::POS_ACCESS->value,
            PermissionName::ORDER_ACCESS->value,
            PermissionName::DISCOUNT_MANAGE->value,
            PermissionName::SETTING_STORE_MANAGE->value,
        ] as $permissionName) {
            Permission::firstOrCreate(['name' => $permissionName]);
        }

        $adminRole = Role::firstOrCreate(['name' => 'admin']);
        $adminRole->givePermissionTo([
            PermissionName::DASHBOARD_VIEW->value,
            PermissionName::POS_ACCESS->value,
            PermissionName::ORDER_ACCESS->value,
            PermissionName::DISCOUNT_MANAGE->value,
            PermissionName::SETTING_STORE_MANAGE->value,
        ]);

        $cashierRole = Role::firstOrCreate(['name' => 'cashier']);
        $cashierRole->givePermissionTo([
            PermissionName::POS_ACCESS->value,
            PermissionName::ORDER_ACCESS->value,
        ]);

        $this->admin = User::factory()->create();
        $this->admin->assignRole($adminRole);

        $this->cashier = User::factory()->create();
        $this->cashier->assignRole($cashierRole);
        app(CashDrawerService::class)->openShift((int) $this->cashier->getKey(), 0);

        DB::table('categories')->insert([
            ['id' => 1, 'cat_name' => 'coffee', 'created_at' => now(), 'updated_at' => now()],
        ]);

        $this->item = Item::factory()->create([
            'category_id' => 1,
            'name' => 'Latte',
            'price' => 25000,
            'stock' => 50,
            'is_active' => true,
        ]);

        app(ModuleRegistry::class)->setEnabled('discounts', true);
        app(ModuleRegistry::class)->setEnabled('online_ordering', true);
        app(SettingService::class)->set('module', 'module.online_ordering.require_email_otp', false);
        app(SettingService::class)->set('payment', 'payment.midtrans.server_key', 'SB-Mid-server-test-key-1234');
    }

    public function test_admin_can_crud_and_toggle_coupons_and_cashier_is_forbidden(): void
    {
        $this->actingAs($this->cashier)
            ->get(route('discounts.index'))
            ->assertForbidden();

        $this->actingAs($this->admin)
            ->get(route('discounts.index'))
            ->assertOk()
            ->assertInertia(fn ($page) => $page->component('Discounts::admin/Index'));

        $this->actingAs($this->admin)
            ->post(route('discounts.store'), [
                'code' => '  ngopisore20 ',
                'name' => 'Afternoon Coffee',
                'type' => 'percent',
                'value' => 20,
                'max_discount' => 15000,
                'min_order_amount' => 40000,
                'usage_limit' => 50,
                'channel' => 'all',
                'is_active' => true,
            ])
            ->assertRedirect();

        $coupon = Coupon::query()->where('code', 'NGOPISORE20')->firstOrFail();
        $this->assertSame('percent', $coupon->type);
        $this->assertSame(15000.0, (float) $coupon->max_discount);
        $this->assertSame(40000.0, (float) $coupon->min_order_amount);

        $this->actingAs($this->admin)
            ->patch(route('discounts.toggle', $coupon))
            ->assertRedirect();
        $this->assertFalse($coupon->fresh()->is_active);

        $this->actingAs($this->admin)
            ->put(route('discounts.update', $coupon), [
                'code' => 'NGOPISORE20',
                'name' => 'Updated Promo',
                'type' => 'fixed',
                'value' => 10000,
                'max_discount' => 99999,
                'min_order_amount' => '',
                'channel' => 'cashier',
                'is_active' => true,
            ])
            ->assertRedirect();

        $coupon->refresh();
        $this->assertSame('fixed', $coupon->type);
        $this->assertNull($coupon->max_discount);
        $this->assertNull($coupon->min_order_amount);
        $this->assertSame('cashier', $coupon->channel);
        $this->assertTrue($coupon->is_active);

        // Unused coupon is hard-deleted so code can be reused.
        $this->actingAs($this->admin)
            ->delete(route('discounts.destroy', $coupon))
            ->assertRedirect();
        $this->assertDatabaseMissing('coupons', ['code' => 'NGOPISORE20']);
    }

    public function test_preview_validates_time_quota_combined_channel_and_min_order(): void
    {
        Coupon::query()->create([
            'code' => 'INACTIVE',
            'name' => 'Inactive',
            'type' => 'fixed',
            'value' => 5000,
            'channel' => 'all',
            'is_active' => false,
        ]);

        Coupon::query()->create([
            'code' => 'CASHIERONLY',
            'name' => 'POS Only',
            'type' => 'fixed',
            'value' => 5000,
            'channel' => 'cashier',
            'is_active' => true,
        ]);

        Coupon::query()->create([
            'code' => 'FUTURE',
            'name' => 'Future Promo',
            'type' => 'fixed',
            'value' => 5000,
            'starts_at' => now()->addDay(),
            'channel' => 'all',
            'is_active' => true,
        ]);

        Coupon::query()->create([
            'code' => 'EXPIRED',
            'name' => 'Expired Promo',
            'type' => 'fixed',
            'value' => 5000,
            'ends_at' => now()->subHour(),
            'channel' => 'all',
            'is_active' => true,
        ]);

        Coupon::query()->create([
            'code' => 'FULL',
            'name' => 'Full Quota',
            'type' => 'fixed',
            'value' => 5000,
            'usage_limit' => 2,
            'used_count' => 2,
            'channel' => 'all',
            'is_active' => true,
        ]);

        Coupon::query()->create([
            'code' => 'MIN100K',
            'name' => 'Min 100K',
            'type' => 'percent',
            'value' => 20,
            'max_discount' => 25000,
            'min_order_amount' => 100000,
            'starts_at' => now()->subHour(),
            'ends_at' => now()->addHour(),
            'usage_limit' => 5,
            'used_count' => 4,
            'channel' => 'all',
            'is_active' => true,
        ]);

        // Unauthenticated cannot preview cashier channel.
        $this->postJson(route('discounts.preview'), [
            'code' => 'CASHIERONLY',
            'channel' => 'cashier',
            'cart' => [['id' => $this->item->id, 'quantity' => 2]],
        ])->assertForbidden();

        // Wrong channel.
        $this->postJson(route('discounts.preview'), [
            'code' => 'CASHIERONLY',
            'channel' => 'online_ordering',
            'cart' => [['id' => $this->item->id, 'quantity' => 2]],
        ])->assertUnprocessable()->assertJson(['valid' => false]);

        foreach (['MISSING', 'INACTIVE', 'FUTURE', 'EXPIRED', 'FULL'] as $code) {
            $this->actingAs($this->cashier)
                ->postJson(route('discounts.preview'), [
                    'code' => $code,
                    'channel' => 'cashier',
                    'cart' => [['id' => $this->item->id, 'quantity' => 2]],
                ])
                ->assertUnprocessable()
                ->assertJson(['valid' => false]);
        }

        // Below minimum purchase (2 * 25000 = 50000 < 100000).
        $this->postJson(route('discounts.preview'), [
            'code' => 'MIN100K',
            'channel' => 'online_ordering',
            'cart' => [['id' => $this->item->id, 'quantity' => 2]],
        ])->assertUnprocessable()->assertJsonFragment(['valid' => false]);

        // At/above minimum purchase (6 * 25000 = 150000 -> 20% = 30000 capped at 25000).
        // Taxable = 150000 - 25000 = 125000, tax 10% = 12500, grandTotal = 137500.
        $this->postJson(route('discounts.preview'), [
            'code' => 'min100k',
            'channel' => 'online_ordering',
            'cart' => [['id' => $this->item->id, 'quantity' => 6]],
        ])
            ->assertOk()
            ->assertJson([
                'valid' => true,
                'code' => 'MIN100K',
                'subtotal' => 150000,
                'discountAmount' => 25000,
                'taxAmount' => 12500,
                'grandTotal' => 137500,
            ]);
    }

    public function test_cashier_cash_order_applies_coupon_and_confirms_immediately(): void
    {
        $coupon = Coupon::query()->create([
            'code' => 'CASH10K',
            'name' => 'Cash 10K Off',
            'type' => 'fixed',
            'value' => 10000,
            'min_order_amount' => 25000,
            'usage_limit' => 3,
            'channel' => 'cashier',
            'is_active' => true,
        ]);

        // 2 * 25000 = 50000, discount = 10000, taxable = 40000, tax 10% = 4000, grand_total = 44000.
        $this->actingAs($this->cashier)
            ->post(route('cashier.store'), [
                'customerName' => 'Budi',
                'paymentMethod' => 'cash',
                'paymentAmount' => 50000,
                'tableNumber' => 1,
                'couponCode' => 'cash10k',
                'cart' => [['id' => $this->item->id, 'quantity' => 2]],
            ])
            ->assertRedirect()
            ->assertSessionHas('orderSuccess');

        $order = Order::query()->latest('id')->firstOrFail();
        $this->assertSame(50000.0, (float) $order->subtotal);
        $this->assertSame(10000.0, (float) $order->discount);
        $this->assertSame('CASH10K', $order->coupon_code);
        $this->assertSame(4000.0, (float) $order->tax);
        $this->assertSame(44000.0, (float) $order->grand_total);
        $this->assertSame(6000.0, (float) $order->change_amount);

        $this->assertSame(1, $coupon->fresh()->used_count);
        $this->assertDatabaseHas('coupon_redemptions', [
            'coupon_id' => $coupon->id,
            'order_id' => $order->id,
            'coupon_code' => 'CASH10K',
            'status' => CouponRedemption::STATUS_CONFIRMED,
            'discount_amount' => 10000,
        ]);

        // Redeemed coupon is soft-deleted so audit trail remains intact.
        $this->actingAs($this->admin)
            ->delete(route('discounts.destroy', $coupon))
            ->assertRedirect();
        $this->assertSoftDeleted('coupons', ['id' => $coupon->id]);
    }

    public function test_transfer_order_passes_discount_to_payment_gateway_and_releases_on_duplicate_webhook(): void
    {
        $coupon = Coupon::query()->create([
            'code' => 'SNAP10',
            'name' => 'Snap 10%',
            'type' => 'percent',
            'value' => 10,
            'usage_limit' => 1,
            'channel' => 'all',
            'is_active' => true,
        ]);

        $capturedOrderData = null;

        $this->mock(PaymentGateway::class, function (MockInterface $mock) use (&$capturedOrderData): void {
            $mock->shouldReceive('getDefaultDriver')->andReturn('midtrans');
            $mock->shouldReceive('getClientConfig')->andReturn(['configured' => true]);
            $mock->shouldReceive('createPayment')
                ->once()
                ->withArgs(function (PaymentOrderData $orderData) use (&$capturedOrderData): bool {
                    $capturedOrderData = $orderData;

                    return true;
                })
                ->andReturn(new PaymentCheckoutResult(
                    provider: 'midtrans',
                    flow: PaymentFlow::SNAP_POPUP,
                    snapToken: 'snap-discount-token',
                ));
        });

        // 2 * 25000 = 50000, 10% = 5000, taxable = 45000, tax 10% = 4500, grand = 49500.
        $this->actingAs($this->cashier)
            ->post(route('cashier.store'), [
                'customerName' => 'Siti',
                'paymentMethod' => 'transfer',
                'paymentAmount' => 49500,
                'tableNumber' => 2,
                'couponCode' => 'SNAP10',
                'cart' => [['id' => $this->item->id, 'quantity' => 2]],
            ])
            ->assertRedirect()
            ->assertSessionHas('orderSuccess');

        $this->assertNotNull($capturedOrderData);
        $this->assertSame(5000.0, $capturedOrderData->discount);
        $this->assertSame('SNAP10', $capturedOrderData->couponCode);
        $this->assertSame(49500.0, $capturedOrderData->grandTotal);
        $this->assertSame(1, $coupon->fresh()->used_count);

        // Duplicate Midtrans cancel webhook releases coupon quota ONCE.
        $order = Order::query()->latest('id')->firstOrFail();
        $gross = '49500.00';
        $sig = hash('sha512', $order->order_code.'200'.$gross.'SB-Mid-server-test-key-1234');
        $webhook = [
            'order_id' => $order->order_code,
            'transaction_status' => 'cancel',
            'fraud_status' => '',
            'transaction_id' => 'tx-cancel-1',
            'status_code' => '200',
            'gross_amount' => $gross,
            'signature_key' => $sig,
        ];

        $this->postJson('/api/webhooks/payment/midtrans', $webhook)->assertOk();
        $this->postJson('/api/webhooks/payment/midtrans', $webhook)->assertOk();

        $this->assertSame(0, $coupon->fresh()->used_count);
        $this->assertDatabaseHas('coupon_redemptions', [
            'order_id' => $order->id,
            'status' => CouponRedemption::STATUS_RELEASED,
        ]);
    }

    public function test_payment_init_failure_cancels_order_and_releases_coupon_quota(): void
    {
        $coupon = Coupon::query()->create([
            'code' => 'SNAPFAIL',
            'name' => 'Snap Fail Test',
            'type' => 'percent',
            'value' => 10,
            'usage_limit' => 1,
            'channel' => 'all',
            'is_active' => true,
        ]);

        $this->mock(PaymentGateway::class, function (MockInterface $mock): void {
            $mock->shouldReceive('getDefaultDriver')->andReturn('midtrans');
            $mock->shouldReceive('getClientConfig')->andReturn(['configured' => true]);
            $mock->shouldReceive('createPayment')
                ->once()
                ->andThrow(new \RuntimeException('Gateway down'));
        });

        $this->actingAs($this->cashier)
            ->post(route('cashier.store'), [
                'customerName' => 'Andi',
                'paymentMethod' => 'transfer',
                'paymentAmount' => 49500,
                'tableNumber' => 3,
                'couponCode' => 'SNAPFAIL',
                'cart' => [['id' => $this->item->id, 'quantity' => 2]],
            ])
            ->assertSessionHasErrors('message');

        $this->assertSame(0, $coupon->fresh()->used_count);
        $order = Order::query()->latest('id')->firstOrFail();
        $this->assertSame(OrderStatus::CANCEL, $order->status);
        $this->assertDatabaseHas('coupon_redemptions', [
            'order_id' => $order->id,
            'status' => CouponRedemption::STATUS_RELEASED,
        ]);
    }

    public function test_order_paid_confirms_redemption_and_expiry_releases_it(): void
    {
        $coupon = Coupon::query()->create([
            'code' => 'ONLINE5K',
            'name' => 'Online 5K',
            'type' => 'fixed',
            'value' => 5000,
            'usage_limit' => 2,
            'channel' => 'online_ordering',
            'is_active' => true,
        ]);

        // Order 1: online checkout -> settle -> OrderPaid listener confirms redemption.
        $this->post(route('online-ordering.storefront.store'), [
            'customerName' => 'Guest One',
            'orderType' => 'takeaway',
            'paymentMethod' => 'cash',
            'couponCode' => 'ONLINE5K',
            'cart' => [['id' => $this->item->id, 'quantity' => 1]],
        ])->assertRedirect();

        $orderOne = Order::query()->latest('id')->firstOrFail();
        $this->assertSame(OrderStatus::PENDING, $orderOne->status);
        $this->assertSame(1, $coupon->fresh()->used_count);
        $this->assertDatabaseHas('coupon_redemptions', [
            'order_id' => $orderOne->id,
            'status' => CouponRedemption::STATUS_RESERVED,
        ]);

        $this->actingAs($this->cashier)
            ->post(route('orders.updateStatus', $orderOne))
            ->assertRedirect();

        $this->assertSame(OrderStatus::SETTLEMENT, $orderOne->fresh()->status);
        $this->assertDatabaseHas('coupon_redemptions', [
            'order_id' => $orderOne->id,
            'status' => CouponRedemption::STATUS_CONFIRMED,
        ]);

        // Order 2: online checkout -> expire -> releases quota back to 1.
        $this->post(route('online-ordering.storefront.store'), [
            'customerName' => 'Guest Two',
            'orderType' => 'takeaway',
            'paymentMethod' => 'cash',
            'couponCode' => 'ONLINE5K',
            'cart' => [['id' => $this->item->id, 'quantity' => 1]],
        ])->assertRedirect();

        $orderTwo = Order::query()->latest('id')->firstOrFail();
        $this->assertSame(2, $coupon->fresh()->used_count);

        app(OrderService::class)->expirePendingOrder($orderTwo->id);

        $this->assertSame(OrderStatus::EXPIRE, $orderTwo->fresh()->status);
        $this->assertSame(1, $coupon->fresh()->used_count);
        $this->assertDatabaseHas('coupon_redemptions', [
            'order_id' => $orderTwo->id,
            'status' => CouponRedemption::STATUS_RELEASED,
        ]);
    }

    public function test_disabled_discounts_module_returns_404_and_rejects_checkout_coupon(): void
    {
        Coupon::query()->create([
            'code' => 'DISABLEDMOD',
            'name' => 'Test',
            'type' => 'fixed',
            'value' => 5000,
            'channel' => 'all',
            'is_active' => true,
        ]);

        app(ModuleRegistry::class)->setEnabled('discounts', false);

        $this->actingAs($this->admin)
            ->get(route('discounts.index'))
            ->assertNotFound();

        $this->actingAs($this->cashier)
            ->postJson(route('discounts.preview'), [
                'code' => 'DISABLEDMOD',
                'channel' => 'cashier',
                'cart' => [['id' => $this->item->id, 'quantity' => 1]],
            ])
            ->assertNotFound();

        $this->actingAs($this->cashier)
            ->post(route('cashier.store'), [
                'customerName' => 'Blocked',
                'paymentMethod' => 'cash',
                'paymentAmount' => 50000,
                'tableNumber' => 1,
                'couponCode' => 'DISABLEDMOD',
                'cart' => [['id' => $this->item->id, 'quantity' => 1]],
            ])
            ->assertSessionHasErrors('couponCode');
    }
}
