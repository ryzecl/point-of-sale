<?php

namespace App\DTOs\Ordering;

use App\Enums\OrderStatus;
use Carbon\CarbonInterface;

readonly class OrderDetailData
{
    /**
     * @param  list<OrderLineItemData>  $items
     */
    public function __construct(
        public int $id,
        public string $orderCode,
        public OrderStatus $status,
        public CarbonInterface $createdAt,
        public float $subtotal,
        public float $tax,
        public float $grandTotal,
        public int $tableNumber,
        public string $paymentMethod,
        public array $items,
        public ?PendingPaymentData $pendingPayment = null,
        public float $discount = 0.0,
        public ?string $couponCode = null,
    ) {}
}
