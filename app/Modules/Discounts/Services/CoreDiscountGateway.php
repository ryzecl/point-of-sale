<?php

namespace App\Modules\Discounts\Services;

use App\Contracts\DiscountGateway;
use App\DTOs\Discount\CouponPreviewData;
use App\DTOs\Discount\ReservedCouponData;
use App\Modules\Discounts\Models\Coupon;
use App\Modules\Discounts\Models\CouponRedemption;
use App\Support\Modules\ModuleRegistry;
use Illuminate\Validation\ValidationException;

class CoreDiscountGateway implements DiscountGateway
{
    public function __construct(
        private readonly CouponService $coupons,
        private readonly ModuleRegistry $modules,
    ) {}

    public function previewCoupon(string $code, float $subtotal, string $channel): CouponPreviewData
    {
        if (! $this->modules->isEnabled('discounts')) {
            return new CouponPreviewData(
                valid: false,
                message: 'Discount coupons are currently disabled.',
            );
        }

        $coupon = Coupon::query()
            ->where('code', $this->coupons->normalizeCode($code))
            ->first();

        return $this->coupons->evaluate($coupon, $subtotal, $channel);
    }

    public function reserveCoupon(string $code, float $subtotal, string $channel): ReservedCouponData
    {
        if (! $this->modules->isEnabled('discounts')) {
            throw ValidationException::withMessages([
                'couponCode' => 'Discount coupons are currently disabled.',
            ]);
        }

        $normalized = $this->coupons->normalizeCode($code);

        // Lock coupon row inside the order transaction so concurrent checkouts cannot exceed usage_limit.
        $coupon = Coupon::query()
            ->where('code', $normalized)
            ->lockForUpdate()
            ->first();

        $preview = $this->coupons->evaluate($coupon, $subtotal, $channel);

        if (! $preview->valid || $coupon === null) {
            throw ValidationException::withMessages([
                'couponCode' => $preview->message,
            ]);
        }

        $coupon->increment('used_count');

        return new ReservedCouponData(
            couponId: (int) $coupon->getKey(),
            code: $coupon->code,
            name: $coupon->name,
            type: $coupon->type,
            value: (float) $coupon->value,
            discountAmount: $preview->discountAmount,
        );
    }

    public function recordRedemption(
        ReservedCouponData $reserved,
        int $orderId,
        string $orderCode,
        float $subtotal,
        string $channel,
        bool $confirmImmediately = false,
    ): void {
        CouponRedemption::query()->create([
            'coupon_id' => $reserved->couponId,
            'order_id' => $orderId,
            'order_code' => $orderCode,
            'coupon_code' => $reserved->code,
            'channel' => $channel,
            'subtotal_amount' => $subtotal,
            'discount_amount' => $reserved->discountAmount,
            'status' => $confirmImmediately
                ? CouponRedemption::STATUS_CONFIRMED
                : CouponRedemption::STATUS_RESERVED,
            'confirmed_at' => $confirmImmediately ? now() : null,
        ]);
    }

    public function releaseCouponForOrder(int $orderId): void
    {
        // Intentionally runs even if the discounts module was toggled off after order creation.
        $redemption = CouponRedemption::query()
            ->where('order_id', $orderId)
            ->where('status', CouponRedemption::STATUS_RESERVED)
            ->lockForUpdate()
            ->first();

        if ($redemption === null) {
            return;
        }

        $coupon = Coupon::withTrashed()
            ->lockForUpdate()
            ->find($redemption->coupon_id);

        $redemption->update([
            'status' => CouponRedemption::STATUS_RELEASED,
            'released_at' => now(),
        ]);

        if ($coupon !== null && $coupon->used_count > 0) {
            $coupon->decrement('used_count');
        }
    }
}
