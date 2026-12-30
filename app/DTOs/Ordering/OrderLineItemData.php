<?php

namespace App\DTOs\Ordering;

readonly class OrderLineItemData
{
    public function __construct(
        public string $name,
        public int $quantity,
        public float $price,
        public float $tax,
        public float $totalPrice,
    ) {}
}
