<?php

namespace App\DTOs\Ordering;

readonly class PublicOrderRequestData
{
    /**
     * @param  list<array{id: int, quantity: int}>  $cart
     */
    public function __construct(
        public string $customerName,
        public string $paymentMethod,
        public array $cart,
        public int $tableNumber,
        public ?string $note = null,
        public ?string $couponCode = null,
    ) {}
}
