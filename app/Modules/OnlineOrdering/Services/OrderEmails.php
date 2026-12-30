<?php

namespace App\Modules\OnlineOrdering\Services;

use App\Enums\OrderStatus;
use App\Modules\OnlineOrdering\Jobs\SendOrderEmail;
use App\Modules\OnlineOrdering\Models\GuestPurchase;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;
use Throwable;

class OrderEmails
{
    public function __construct(private readonly GuestEmailSettings $settings) {}

    public function queueForOrder(int $orderId, OrderStatus $event): void
    {
        $afterCommit = function () use ($orderId, $event): void {
            try {
                if ($this->enabledFor($event) && GuestPurchase::query()
                    ->where('order_id', $orderId)
                    ->whereNotNull('verified_at')
                    ->exists()
                ) {
                    SendOrderEmail::dispatch($orderId, $event);
                }
            } catch (Throwable $exception) {
                Log::warning('Unable to queue a guest order email.', [
                    'order_id' => $orderId,
                    'status' => $event->value,
                    'error_type' => $exception::class,
                ]);
            }
        };

        DB::afterCommit($afterCommit);
    }

    public function enabledFor(OrderStatus $event): bool
    {
        return match ($event) {
            OrderStatus::PENDING => $this->settings->notificationsEnabled(),
            OrderStatus::SETTLEMENT => $this->settings->receiptsEnabled(),
            default => $this->settings->statusUpdatesEnabled(),
        };
    }
}
