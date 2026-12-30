<?php

namespace App\Events;

use App\Enums\OrderStatus;
use Illuminate\Foundation\Events\Dispatchable;

readonly class OrderPlaced
{
    use Dispatchable;

    public function __construct(
        public int $orderId,
        public string $orderCode,
        public OrderStatus $status,
        public string $paymentMethod,
        public float $grandTotal,
        public string $source,
    ) {}
}
