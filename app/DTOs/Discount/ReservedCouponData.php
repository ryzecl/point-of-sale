<?php

namespace App\DTOs\Discount;

readonly class ReservedCouponData
{
    public function __construct(
        public int $couponId,
        public string $code,
        public string $name,
        public string $type,
        public float $value,
        public float $discountAmount,
    ) {}
}
