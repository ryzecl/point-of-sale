<?php

namespace App\Contracts;

use App\DTOs\Discount\CouponPreviewData;
use App\DTOs\Discount\ReservedCouponData;

interface DiscountGateway
{
    public function previewCoupon(string $code, float $subtotal, string $channel): CouponPreviewData;

    /**
     * Must be called inside an active DB transaction.
     * Locks the coupon row (lockForUpdate), validates all rules, increments used_count,
     * and returns ReservedCouponData. Throws ValidationException on rule violation.
     */
    public function reserveCoupon(string $code, float $subtotal, string $channel): ReservedCouponData;

    /**
     * Records the redemption row for a newly created order inside the same DB transaction.
     */
    public function recordRedemption(
        ReservedCouponData $reserved,
        int $orderId,
        string $orderCode,
        float $subtotal,
        string $channel,
        bool $confirmImmediately = false,
    ): void;

    /**
     * Idempotently releases any reserved redemption for the given order and restores coupon used_count.
     */
    public function releaseCouponForOrder(int $orderId): void;
}
