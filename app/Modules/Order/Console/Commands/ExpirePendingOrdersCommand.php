<?php

namespace App\Modules\Order\Console\Commands;

use App\Enums\OrderStatus;
use App\Modules\Order\Models\Order;
use App\Modules\Order\Services\OrderService;
use Illuminate\Console\Command;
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
            if ($orderService->expirePendingOrder((int) $orderId)) {
                $expiredCount++;
            }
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
