<?php

namespace App\Console\Commands;

use App\Enums\OrderStatus;
use App\Models\Order;
use App\Services\OrderService;
use Illuminate\Console\Command;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;

class ExpirePendingOrdersCommand extends Command
{
    protected $signature = 'orders:expire-pending {--minutes=15 : Expire pending orders older than this many minutes}';

    protected $description = 'Expire unpaid pending orders older than the configured threshold and restore their stock';

    public function handle(OrderService $orderService): int
    {
        $minutes = max(1, (int) $this->option('minutes'));
        $cutoff = now()->subMinutes($minutes);

        $orderIds = Order::query()
            ->where('status', OrderStatus::PENDING->value)
            ->where('created_at', '<=', $cutoff)
            ->pluck('id');

        $expiredCount = 0;

        foreach ($orderIds as $orderId) {
            DB::transaction(function () use ($orderId, $orderService, &$expiredCount): void {
                $order = Order::lockForUpdate()->find($orderId);

                if (! $order || $order->status !== OrderStatus::PENDING) {
                    return;
                }

                $orderService->restoreStock($order);
                $order->update(['status' => OrderStatus::EXPIRE]);
                $expiredCount++;
            });
        }

        if ($expiredCount > 0) {
            Log::info('Expired stale pending orders and restored stock.', [
                'count' => $expiredCount,
                'older_than_minutes' => $minutes,
            ]);
        }

        $this->info("Expired {$expiredCount} pending order(s).");

        return self::SUCCESS;
    }
}
