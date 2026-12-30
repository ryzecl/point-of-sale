<?php

namespace App\Modules\OnlineOrdering\Tests;

use App\Enums\OrderStatus;
use App\Modules\OnlineOrdering\Services\GuestOrderHistory;
use App\Modules\OnlineOrdering\Services\TableTokenService;
use App\Modules\Order\Models\Order;
use App\Modules\Settings\Services\SettingService;
use App\Support\Modules\ModuleRegistry;
use Illuminate\Support\Facades\Storage;

class GuestOrderHistoryTest extends OnlineOrderingTestCase
{
    public function test_snap_resume_is_only_available_to_the_ordering_session_while_pending(): void
    {
        Storage::fake('public');
        Storage::disk('public')->put('settings/guest-qr.png', 'qris-image');
        app(ModuleRegistry::class)->setEnabled('online_ordering', true);
        app(SettingService::class)->setMany('payment', [
            'payment.active_provider' => 'manual_qris',
            'payment.manual_qris.image_path' => 'settings/guest-qr.png',
            'payment.midtrans.client_key' => 'test-client',
            'payment.midtrans.server_key' => 'test-server',
        ]);
        $this->post('/menu/order', [
            'customerName' => 'Guest',
            'orderType' => 'takeaway',
            'paymentMethod' => 'transfer',
            'cart' => [['id' => $this->item->id, 'quantity' => 1]],
        ])->assertRedirectContains('/my-orders/');

        // Reproduce a saved Snap checkout without contacting a payment provider.
        $order = Order::firstOrFail();
        $order->update([
            'payment_provider' => 'midtrans',
            'snap_token' => 'resume-token',
            'payment_payload' => ['flow' => 'snap_popup', 'externalReference' => 'private-reference'],
        ]);
        $url = '/my-orders/'.array_key_first(session()->get(GuestOrderHistory::SESSION_KEY));
        $this->get($url)->assertInertia(fn ($page) => $page
            ->where('paymentCheckout.snapToken', 'resume-token')
            ->where('paymentConfig.clientKey', 'test-client')
            ->missing('paymentConfig.serverKey')
            ->missing('paymentCheckout.externalReference')
            ->missing('order.snap_token')
        );

        $order->update(['status' => OrderStatus::EXPIRE]);
        $this->get($url)->assertInertia(fn ($page) => $page
            ->where('paymentCheckout', null)
            ->where('paymentConfig', null)
        );
        $this->flushSession();
        $this->get($url)->assertNotFound();
    }

    public function test_guest_history_and_details_are_limited_to_the_session_that_ordered(): void
    {
        app(ModuleRegistry::class)->setEnabled('online_ordering', true);
        $table = app(TableTokenService::class)->createForTable(17);

        $this->get('/my-orders')->assertInertia(fn ($page) => $page
            ->component('OnlineOrdering::public/orders/Index')
            ->has('orders', 0)
        );

        $response = $this->post('/order/'.$table->token, [
            'customerName' => 'Table Guest',
            'tableNumber' => 99,
            'paymentMethod' => 'cash',
            'cart' => [
                ['id' => $this->item->id, 'quantity' => 2, 'price' => 1],
            ],
        ])->assertRedirectContains('/my-orders/');

        $order = Order::firstOrFail();
        $publicId = array_key_first(session()->get(GuestOrderHistory::SESSION_KEY));
        $details = route('online-ordering.orders.show', ['id' => $publicId]);
        $confirmation = route('online-ordering.orders.success', ['id' => $publicId]);

        $response->assertRedirect($confirmation);
        $this->assertEquals(8, $this->item->fresh()->stock);
        $this->assertEquals(40000, $order->subtotal);

        $this->get($confirmation)
            ->assertHeader('Cache-Control', 'no-store, private')
            ->assertInertia(fn ($page) => $page
                ->component('OnlineOrdering::public/orders/Show')
                ->where('success', true)
                ->where('menuUrl', '/order/'.$table->token)
                ->where('order.id', $publicId)
                ->where('order.orderCode', $order->order_code)
                ->where('order.status', 'pending')
                ->where('order.tableNumber', 17)
                ->where('order.items.0.name', $this->item->name)
                ->where('order.items.0.quantity', 2)
                ->missing('order.user_id')
                ->missing('order.customerName')
                ->missing('order.payment_payload')
                ->where('paymentCheckout', null)
            );

        $order->update(['status' => OrderStatus::SERVED]);
        $this->get($details)->assertInertia(fn ($page) => $page
            ->where('success', false)
            ->where('order.status', 'served')
        );
        $this->get('/my-orders')->assertInertia(fn ($page) => $page
            ->has('orders', 1)
            ->where('orders.0.id', $publicId)
            ->missing('orders.0.items')
            ->missing('orders.0.paymentCheckout')
        );

        $this->flushSession();

        $this->get($details)->assertNotFound();
        $this->get($confirmation)->assertNotFound();
        $this->get('/my-orders')->assertInertia(fn ($page) => $page->has('orders', 0));
    }

    public function test_guest_can_resume_manual_qris_while_order_is_pending(): void
    {
        Storage::fake('public');
        Storage::disk('public')->put('settings/guest-qr.png', 'qris-image');
        app(ModuleRegistry::class)->setEnabled('online_ordering', true);
        app(SettingService::class)->setMany('payment', [
            'payment.active_provider' => 'manual_qris',
            'payment.manual_qris.image_path' => 'settings/guest-qr.png',
        ]);

        $response = $this->post('/menu/order', [
            'customerName' => 'QRIS Guest',
            'orderType' => 'takeaway',
            'paymentMethod' => 'transfer',
            'cart' => [
                ['id' => $this->item->id, 'quantity' => 1],
            ],
        ])->assertRedirectContains('/my-orders/');

        $confirmation = $response->headers->get('Location');
        $this->get($confirmation)->assertInertia(fn ($page) => $page
            ->where('paymentCheckout.provider', 'manual_qris')
            ->where('paymentCheckout.flow', 'qr_display')
            ->where('paymentCheckout.snapToken', null)
            ->missing('paymentCheckout.externalReference')
            ->where('paymentConfig', null)
        );

        Order::firstOrFail()->update(['status' => OrderStatus::SETTLEMENT]);
        $this->get($confirmation)->assertInertia(fn ($page) => $page
            ->where('order.status', 'settlement')
            ->where('paymentCheckout', null)
        );
    }
}
