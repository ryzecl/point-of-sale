<?php

namespace App\DTOs\Ordering;

use App\Enums\OrderStatus;
use Carbon\CarbonInterface;

readonly class OrderSummaryData
{
    public function __construct(
        public int $id,
        public string $orderCode,
        public OrderStatus $status,
        public CarbonInterface $createdAt,
        public float $grandTotal,
        public int $tableNumber,
        public string $paymentMethod,
    ) {}
}
