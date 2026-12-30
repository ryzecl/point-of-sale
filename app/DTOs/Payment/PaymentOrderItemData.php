<?php

namespace App\DTOs\Payment;

readonly class PaymentOrderItemData
{
    public function __construct(
        public int $itemId,
        public string $name,
        public int $price,
        public int $quantity,
    ) {}
}
