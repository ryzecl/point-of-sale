<?php

namespace App\Events;

use Illuminate\Foundation\Events\Dispatchable;

readonly class OrderPaid
{
    use Dispatchable;

    public function __construct(
        public int $orderId,
        public string $orderCode,
        public float $grandTotal,
        public string $paymentMethod,
        public ?string $paymentProvider,
    ) {}
}
