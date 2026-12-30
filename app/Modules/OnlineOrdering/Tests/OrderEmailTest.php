<?php

namespace App\Modules\OnlineOrdering\Tests;

use App\DTOs\Payment\NormalizedPaymentWebhook;
use App\Enums\NormalizedWebhookStatus;
use App\Enums\OrderStatus;
use App\Models\Role;
use App\Modules\OnlineOrdering\Jobs\SendOrderEmail;
use App\Modules\OnlineOrdering\Mail\OrderEmail;
use App\Modules\OnlineOrdering\Models\GuestPurchase;
use App\Modules\Order\Models\Order;
use App\Modules\Order\Services\OrderService;
use App\Modules\Settings\Services\Email\EmailManager;
use App\Support\Modules\ModuleRegistry;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Queue;
use Illuminate\Support\Str;
use Mockery;
use RuntimeException;

class OrderEmailTest extends OnlineOrderingTestCase
{
    public function test_verified_order_emails_are_queued_via_domain_events_after_commit(): void
    {
        Queue::fake();
        $this->enableEmail();
        app(ModuleRegistry::class)->setOption('online_ordering', 'send_order_updates', true);

        $order = $this->createOrderWithPurchase(verified: true);

        Queue::assertPushed(
            SendOrderEmail::class,
            fn (SendOrderEmail $job): bool => $job->orderId === $order->id && $job->event === OrderStatus::PENDING,
        );

        DB::beginTransaction();
        app(OrderService::class)->handlePaymentWebhook(new NormalizedPaymentWebhook(
            provider: 'midtrans',
            orderCode: $order->order_code,
            status: NormalizedWebhookStatus::PAID,
            externalReference: 'tx-123',
            rawStatus: 'settlement',
        ));
        Queue::assertNotPushed(
            SendOrderEmail::class,
            fn (SendOrderEmail $job): bool => $job->event === OrderStatus::SETTLEMENT,
        );
        DB::commit();

        $order->refresh();
        $order->update(['note' => 'Extra ice']);

        $admin = $this->cashier;
        $admin->assignRole(Role::firstOrCreate(['name' => 'super_admin']));

        app(OrderService::class)->updateStatus($order, $admin);
        app(OrderService::class)->updateStatus($order->refresh(), $admin);

        Queue::assertPushed(SendOrderEmail::class, 4);

        foreach ([OrderStatus::PENDING, OrderStatus::SETTLEMENT, OrderStatus::COOKED, OrderStatus::SERVED] as $event) {
            Queue::assertPushed(
                SendOrderEmail::class,
                fn (SendOrderEmail $job): bool => $job->orderId === $order->id && $job->event === $event,
            );
        }
    }

    public function test_cancel_and_expire_domain_events_queue_status_update_emails(): void
    {
        Queue::fake();
        $this->enableEmail();
        app(ModuleRegistry::class)->setOption('online_ordering', 'send_order_updates', true);

        $cancelledOrder = $this->createOrderWithPurchase(verified: true);
        $expiredOrder = $this->createOrderWithPurchase(verified: true);
        $expiredOrder->forceFill(['created_at' => now()->subMinutes(30)])->saveQuietly();

        app(OrderService::class)->cancelOrder($cancelledOrder);
        $this->artisan('orders:expire-pending --minutes=15')->assertSuccessful();

        Queue::assertPushed(
            SendOrderEmail::class,
            fn (SendOrderEmail $job): bool => $job->orderId === $cancelledOrder->id && $job->event === OrderStatus::CANCEL,
        );
        Queue::assertPushed(
            SendOrderEmail::class,
            fn (SendOrderEmail $job): bool => $job->orderId === $expiredOrder->id && $job->event === OrderStatus::EXPIRE,
        );
    }

    public function test_rollback_and_disabled_or_unverified_order_updates_do_not_enqueue_emails(): void
    {
        Queue::fake();
        $this->enableEmail();
        app(ModuleRegistry::class)->setOption('online_ordering', 'send_order_updates', true);

        $unverifiedOrder = $this->createOrderWithPurchase(verified: false);
        app(OrderService::class)->handlePaymentWebhook(new NormalizedPaymentWebhook(
            provider: 'midtrans',
            orderCode: $unverifiedOrder->order_code,
            status: NormalizedWebhookStatus::PAID,
            externalReference: 'tx-unverified',
            rawStatus: 'settlement',
        ));

        $rollbackOrder = $this->createOrderWithPurchase(verified: true);
        DB::beginTransaction();
        app(OrderService::class)->cancelOrder($rollbackOrder);
        DB::rollBack();

        app(ModuleRegistry::class)->setEnabled('online_ordering', false);
        $this->createOrderWithPurchase(verified: true);

        Queue::assertNotPushed(
            SendOrderEmail::class,
            fn (SendOrderEmail $job): bool => $job->orderId === $unverifiedOrder->id,
        );
        Queue::assertNotPushed(
            SendOrderEmail::class,
            fn (SendOrderEmail $job): bool => $job->orderId === $rollbackOrder->id && $job->event === OrderStatus::CANCEL,
        );
        Queue::assertPushed(SendOrderEmail::class, 1);
    }

    public function test_mail_worker_skips_stale_pending_confirmation_and_deduplicates_paid_receipt(): void
    {
        Queue::fake();
        $this->enableEmail();
        $order = $this->createOrderWithPurchase(verified: true);
        $order->update(['status' => OrderStatus::SERVED, 'snap_token' => 'private-payment-token']);

        $mailer = $this->mock(EmailManager::class);
        $mailer->shouldReceive('send')
            ->once()
            ->with('guest@example.test', Mockery::on(function (OrderEmail $message) use ($order): bool {
                $message->assertHasSubject('Bukti pembayaran #'.$order->order_code);
                $message->assertSeeInHtml($this->item->name);
                $message->assertSeeInHtml('Pembayaran terkonfirmasi');
                $message->assertSeeInHtml(route('online-ordering.orders.index'));
                $message->assertDontSeeInHtml('private-payment-token');

                return true;
            }));

        $this->runEmailJob($order, OrderStatus::PENDING);
        $this->runEmailJob($order, OrderStatus::SETTLEMENT);
        $this->runEmailJob($order, OrderStatus::SETTLEMENT);
    }

    public function test_mail_worker_retries_after_transport_error(): void
    {
        Queue::fake();
        $this->enableEmail();
        $order = $this->createOrderWithPurchase(verified: true);

        $mailer = $this->mock(EmailManager::class);
        $mailer->shouldReceive('send')->once()->ordered()->andThrow(new RuntimeException('Mailer unavailable'));
        $mailer->shouldReceive('send')->once()->ordered();

        try {
            $this->runEmailJob($order, OrderStatus::PENDING);
            $this->fail('Transport failure should allow the queue to retry.');
        } catch (RuntimeException $exception) {
            $this->assertSame('Mailer unavailable', $exception->getMessage());
        }

        $this->runEmailJob($order, OrderStatus::PENDING);
    }

    private function enableEmail(): void
    {
        $modules = app(ModuleRegistry::class);
        $modules->setEnabled('online_ordering', true);
        $modules->setOption('online_ordering', 'email_enabled', true);
        $modules->setOption('online_ordering', 'send_digital_receipt', true);
    }

    private function createOrderWithPurchase(bool $verified): Order
    {
        return app(OrderService::class)->createPublicOrder(
            [
                'customerName' => 'Guest',
                'paymentMethod' => 'cash',
                'cart' => [['id' => $this->item->id, 'quantity' => 1]],
            ],
            0,
            $this->cashier->id,
            static function (Order $order) use ($verified): void {
                GuestPurchase::create([
                    'order_id' => $order->id,
                    'public_id' => (string) Str::uuid(),
                    'email' => 'guest@example.test',
                    'verified_at' => $verified ? now() : null,
                ]);
            },
        )['order'];
    }

    private function runEmailJob(Order $order, OrderStatus $event): void
    {
        app()->call([new SendOrderEmail($order->id, $event), 'handle']);
    }
}
