<?php

namespace App\Modules\OnlineOrdering\Tests;

use App\Enums\OrderStatus;
use App\Modules\Catalog\Models\Item;
use App\Modules\OnlineOrdering\Services\TableTokenService;
use App\Modules\Settings\Services\SettingService;
use App\Support\Modules\ModuleRegistry;

class CheckoutTest extends OnlineOrderingTestCase
{
    public function test_storefront_order_creates_pending_takeaway_and_enforces_require_online_payment(): void
    {
        app(ModuleRegistry::class)->setMany(
            ['online_ordering' => true],
            ['online_ordering' => ['require_online_payment' => false]],
        );

        $this->post('/menu/order', [
            'customerName' => 'Storefront Guest',
            'orderType' => 'takeaway',
            'tableNumber' => null,
            'paymentMethod' => 'cash',
            'cart' => [
                ['id' => $this->item->id, 'quantity' => 1],
            ],
        ])
            ->assertRedirectContains('/my-orders/');

        $this->assertDatabaseHas('orders', [
            'customer_name' => 'Storefront Guest',
            'table_number' => 0,
            'status' => OrderStatus::PENDING->value,
        ]);

        // When require_online_payment is enabled, cash storefront orders are rejected.
        app(ModuleRegistry::class)->setOption('online_ordering', 'require_online_payment', true);

        $this->post('/menu/order', [
            'customerName' => 'Blocked Cash Guest',
            'orderType' => 'takeaway',
            'paymentMethod' => 'cash',
            'cart' => [
                ['id' => $this->item->id, 'quantity' => 1],
            ],
        ])->assertSessionHasErrors('paymentMethod');
    }

    public function test_checkout_loads_current_menu_items_and_respects_table_context(): void
    {
        $modules = app(ModuleRegistry::class);
        $modules->setMany(
            ['online_ordering' => true],
            ['online_ordering' => [
                'require_online_payment' => true,
                'require_table_pin' => true,
            ]],
        );

        $inactiveItem = Item::factory()->create([
            'category_id' => 1,
            'is_active' => false,
        ]);

        $this->item->update(['price' => 23000, 'stock' => 4]);

        $query = http_build_query(['items' => [$this->item->id, $inactiveItem->id]]);

        $this->get('/checkout?'.$query)->assertInertia(fn ($page) => $page
            ->component('OnlineOrdering::public/checkout/Index')
            ->where('token', null)
            ->where('tableNumber', null)
            ->where('requireOnlinePayment', true)
            ->where('requireStorePin', true)
            ->where('requestedItemIds', [$this->item->id, $inactiveItem->id])
            ->has('items', 1)
            ->where('items.0.id', $this->item->id)
            ->where('items.0.price', 23000)
            ->where('items.0.stock', 4)
        );

        $this->get('/checkout?items=invalid')->assertUnprocessable();

        $modules->setOption('online_ordering', 'allow_open_storefront_checkout', false);
        $this->get('/checkout')->assertForbidden();
        $this->get('/checkout?table=invalid')->assertNotFound();

        $table = app(TableTokenService::class)->createForTable(13);
        $this->get('/checkout?table='.$table->token)->assertInertia(fn ($page) => $page
            ->where('token', $table->token)
            ->where('tableNumber', 13)
            ->where('requireOnlinePayment', false)
            ->where('requireStorePin', true)
        );

        $table->update(['expires_at' => now()->subSecond()]);
        $this->get('/checkout?table='.$table->token)->assertNotFound();
    }

    public function test_checkout_rejects_cash_if_online_payment_is_required_but_unavailable(): void
    {
        $modules = app(ModuleRegistry::class);
        $modules->setMany(
            ['online_ordering' => true],
            ['online_ordering' => ['require_online_payment' => true]],
        );
        $settings = app(SettingService::class);
        $settings->set('payment', 'payment.non_cash_enabled', false);

        $this->get('/checkout')->assertInertia(fn ($page) => $page
            ->where('requireOnlinePayment', true)
            ->where('paymentAvailability.non_cash_enabled', false)
        );

        $payload = [
            'customerName' => 'Storefront Guest',
            'orderType' => 'takeaway',
            'paymentMethod' => 'cash',
            'cart' => [['id' => $this->item->id, 'quantity' => 1]],
        ];
        $this->post('/menu/order', $payload)->assertSessionHasErrors('paymentMethod');

        $modules->setOption('online_ordering', 'require_online_payment', false);
        $settings->set('payment', 'payment.cash_enabled', false);
        $this->post('/menu/order', $payload)->assertSessionHasErrors('paymentMethod');

        $table = app(TableTokenService::class)->createForTable(12);
        $this->post('/order/'.$table->token, $payload)->assertSessionHasErrors('paymentMethod');

        $this->assertDatabaseCount('orders', 0);
        $this->assertEquals(10, $this->item->fresh()->stock);
    }

    public function test_checkout_rejects_duplicate_cart_lines(): void
    {
        app(ModuleRegistry::class)->setEnabled('online_ordering', true);

        $this->post('/menu/order', [
            'customerName' => 'Storefront Guest',
            'orderType' => 'takeaway',
            'paymentMethod' => 'cash',
            'cart' => [
                ['id' => $this->item->id, 'quantity' => 1],
                ['id' => $this->item->id, 'quantity' => 1],
            ],
        ])->assertSessionHasErrors('cart.0.id');

        $this->assertDatabaseCount('orders', 0);
    }

    public function test_expired_table_during_checkout_returns_to_the_unavailable_table_screen(): void
    {
        app(ModuleRegistry::class)->setEnabled('online_ordering', true);
        $table = app(TableTokenService::class)->createForTable(9);
        $checkout = '/checkout?table='.$table->token;
        $this->get($checkout)->assertOk();
        $table->update(['is_active' => false]);

        $this->from($checkout)->post('/order/'.$table->token, [
            'customerName' => 'Guest',
            'paymentMethod' => 'cash',
            'cart' => [['id' => $this->item->id, 'quantity' => 1]],
        ])->assertRedirect('/order/'.$table->token);

        $this->get('/order/'.$table->token)->assertInertia(fn ($page) => $page->where('tokenValid', false));
        $this->assertDatabaseCount('orders', 0);
    }
}
