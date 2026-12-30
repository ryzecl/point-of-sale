<?php

namespace App\Modules\OnlineOrdering\Jobs;

use App\Contracts\AppSettingsStore;
use App\Contracts\OrderingGateway;
use App\Contracts\TransactionalMailer;
use App\Enums\OrderStatus;
use App\Modules\OnlineOrdering\Mail\OrderEmail;
use App\Modules\OnlineOrdering\Models\GuestPurchase;
use App\Modules\OnlineOrdering\Services\OrderEmails;
use Illuminate\Contracts\Queue\ShouldBeEncrypted;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Foundation\Queue\Queueable;
use Illuminate\Support\Facades\Cache;

class SendOrderEmail implements ShouldBeEncrypted, ShouldQueue
{
    use Queueable;

    public int $tries = 3;

    public int $timeout = 30;

    /** @var list<int> */
    public array $backoff = [30, 120];

    public function __construct(public readonly int $orderId, public readonly OrderStatus $event) {}

    public function handle(
        TransactionalMailer $email,
        OrderEmails $emails,
        OrderingGateway $ordering,
        AppSettingsStore $settings,
    ): void {
        if (! $emails->enabledFor($this->event)) {
            return;
        }

        $key = "online-ordering.mail.{$this->orderId}.{$this->event->value}";

        Cache::lock($key.'.lock', 45)->block(5, function () use ($key, $email, $ordering, $settings): void {
            if (Cache::has($key)) {
                return;
            }

            $order = $ordering->findOrderDetail($this->orderId);

            if ($order === null || ! $this->matchesCurrentStatus($order->status)) {
                return;
            }

            $purchase = GuestPurchase::query()
                ->where('order_id', $this->orderId)
                ->whereNotNull('verified_at')
                ->first();

            if ($purchase === null || ! is_string($purchase->email) || $purchase->email === '') {
                return;
            }

            $email->send($purchase->email, new OrderEmail($order, $this->event, $settings->getStoreSettings()['name']));

            Cache::put($key, true, now()->addDays(30));
        });
    }

    private function matchesCurrentStatus(OrderStatus $status): bool
    {
        return $this->event === OrderStatus::SETTLEMENT ? $status->isPaid() : $status === $this->event;
    }
}
