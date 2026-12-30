<?php

namespace App\Events;

use App\Enums\OrderStatus;
use Illuminate\Foundation\Events\Dispatchable;

readonly class OrderStatusChanged
{
    use Dispatchable;

    public function __construct(
        public int $orderId,
        public string $orderCode,
        public OrderStatus $previousStatus,
        public OrderStatus $currentStatus,
    ) {}
}
