<?php

namespace App\DTOs\Payment;

readonly class PaymentOrderData
{
    /**
     * @param  list<PaymentOrderItemData>  $items
     */
    public function __construct(
        public string $orderCode,
        public float $grandTotal,
        public float $tax,
        public float $taxRate,
        public string $customerName,
        public string $customerEmail,
        public array $items,
        public float $discount = 0.0,
        public ?string $couponCode = null,
    ) {}
}
