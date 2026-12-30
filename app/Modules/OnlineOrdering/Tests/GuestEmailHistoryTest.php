<?php

namespace App\Modules\OnlineOrdering\Tests;

use App\Modules\OnlineOrdering\Models\GuestPurchase;
use App\Support\Modules\ModuleRegistry;
use Illuminate\Support\Facades\Crypt;

class GuestEmailHistoryTest extends OnlineOrderingTestCase
{
    public function test_verified_email_can_recover_orders_from_another_session_and_forget_only_clears_current_access(): void
    {
        $this->withoutExceptionHandling();

        $modules = app(ModuleRegistry::class);
        $modules->setMany(
            ['online_ordering' => true],
            ['online_ordering' => [
                'email_enabled' => true,
                'email_order_history' => true,
                'require_email_otp' => false,
            ]],
        );

        $this->post('/menu/order', [
            'customerName' => 'Email Guest',
            'customerEmail' => 'buyer@example.test',
            'orderType' => 'takeaway',
            'paymentMethod' => 'cash',
            'cart' => [['id' => $this->item->id, 'quantity' => 1]],
        ])->assertRedirectContains('/my-orders/');

        $purchase = GuestPurchase::query()->firstOrFail();
        $this->assertNull($purchase->verified_at);
        $this->flushSession();

        $this->withSession([
            'online_ordering.verified_email' => Crypt::encryptString('buyer@example.test'),
        ])->get('/my-orders')->assertInertia(fn ($page) => $page
            ->has('orders', 1)
            ->where('orders.0.id', $purchase->public_id)
        );

        $this->post('/guest-email/forget')->assertRedirect();
        $this->assertDatabaseHas('guest_purchases', [
            'id' => $purchase->id,
            'verified_at' => null,
        ]);

        $this->flushSession();
        $this->withSession([
            'online_ordering.verified_email' => Crypt::encryptString('buyer@example.test'),
        ])->get('/my-orders')->assertInertia(fn ($page) => $page->has('orders', 1));
    }
}
