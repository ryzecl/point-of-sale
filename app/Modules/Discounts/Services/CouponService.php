<?php

namespace App\Modules\Discounts\Services;

use App\DTOs\Discount\CouponPreviewData;
use App\Modules\Discounts\Models\Coupon;
use Carbon\CarbonInterface;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Support\Str;

class CouponService
{
    public function normalizeCode(string $code): string
    {
        return Str::upper(trim($code));
    }

    public function calculateDiscount(Coupon $coupon, float $subtotal): float
    {
        if ($subtotal <= 0) {
            return 0.0;
        }

        if ($coupon->type === Coupon::TYPE_FIXED) {
            $raw = (float) $coupon->value;
        } else {
            $raw = round($subtotal * ((float) $coupon->value / 100), 0);

            if ($coupon->max_discount !== null && (float) $coupon->max_discount > 0) {
                $raw = min($raw, (float) $coupon->max_discount);
            }
        }

        return round(max(0.0, min($raw, $subtotal)), 2);
    }

    public function evaluate(
        ?Coupon $coupon,
        float $subtotal,
        string $channel,
        ?CarbonInterface $now = null,
    ): CouponPreviewData {
        $now ??= now();

        if ($coupon === null) {
            return new CouponPreviewData(
                valid: false,
                message: 'Coupon code not found.',
            );
        }

        if (! $coupon->is_active) {
            return new CouponPreviewData(
                valid: false,
                message: 'This coupon is currently inactive.',
            );
        }

        if ($coupon->channel !== Coupon::CHANNEL_ALL && $coupon->channel !== $channel) {
            $channelMessage = $coupon->channel === Coupon::CHANNEL_CASHIER
                ? 'This coupon is only valid for Cashier (POS) orders.'
                : 'This coupon is only valid for Online Ordering.';

            return new CouponPreviewData(
                valid: false,
                message: $channelMessage,
            );
        }

        if ($coupon->starts_at !== null && $now->lt($coupon->starts_at)) {
            return new CouponPreviewData(
                valid: false,
                message: 'This coupon is not active yet. Starts on '.$coupon->starts_at->format('d M Y, H:i').'.',
            );
        }

        if ($coupon->ends_at !== null && $now->gt($coupon->ends_at)) {
            return new CouponPreviewData(
                valid: false,
                message: 'This coupon has expired.',
            );
        }

        if ($coupon->usage_limit !== null && $coupon->used_count >= $coupon->usage_limit) {
            return new CouponPreviewData(
                valid: false,
                message: 'This coupon has reached its usage limit.',
            );
        }

        if (
            $coupon->min_order_amount !== null
            && (float) $coupon->min_order_amount > 0
            && $subtotal < (float) $coupon->min_order_amount
        ) {
            $formattedMin = number_format((float) $coupon->min_order_amount, 0, ',', '.');

            return new CouponPreviewData(
                valid: false,
                message: "Minimum order of Rp {$formattedMin} is required for this coupon.",
            );
        }

        $discountAmount = $this->calculateDiscount($coupon, $subtotal);

        if ($discountAmount <= 0) {
            return new CouponPreviewData(
                valid: false,
                message: 'This coupon does not apply to your current order.',
            );
        }

        return new CouponPreviewData(
            valid: true,
            message: 'Coupon applied.',
            code: $coupon->code,
            name: $coupon->name,
            type: $coupon->type,
            value: (float) $coupon->value,
            maxDiscount: $coupon->max_discount !== null ? (float) $coupon->max_discount : null,
            minOrderAmount: $coupon->min_order_amount !== null ? (float) $coupon->min_order_amount : null,
            discountAmount: $discountAmount,
        );
    }

    /**
     * @param  array<string, mixed>  $filters
     */
    public function applyFilters(Builder $query, array $filters): Builder
    {
        $now = now();

        return $query
            ->when($filters['search'] ?? null, static function (Builder $q, string $search): void {
                $q->where(static function (Builder $sub) use ($search): void {
                    $sub->where('code', 'like', "%{$search}%")
                        ->orWhere('name', 'like', "%{$search}%");
                });
            })
            ->when($filters['channel'] ?? null, static function (Builder $q, string $channel): void {
                if (in_array($channel, [Coupon::CHANNEL_ALL, Coupon::CHANNEL_CASHIER, Coupon::CHANNEL_ONLINE], true)) {
                    $q->where('channel', $channel);
                }
            })
            ->when($filters['status'] ?? null, static function (Builder $q, string $status) use ($now): void {
                match ($status) {
                    'inactive' => $q->where('is_active', false),
                    'expired' => $q->where('is_active', true)
                        ->whereNotNull('ends_at')
                        ->where('ends_at', '<', $now),
                    'exhausted' => $q->where('is_active', true)
                        ->where(static fn (Builder $sub) => $sub->whereNull('ends_at')->orWhere('ends_at', '>=', $now))
                        ->whereNotNull('usage_limit')
                        ->whereColumn('used_count', '>=', 'usage_limit'),
                    'scheduled' => $q->where('is_active', true)
                        ->whereNotNull('starts_at')
                        ->where('starts_at', '>', $now)
                        ->where(static fn (Builder $sub) => $sub->whereNull('ends_at')->orWhere('ends_at', '>=', $now))
                        ->where(static fn (Builder $sub) => $sub->whereNull('usage_limit')->orWhereColumn('used_count', '<', 'usage_limit')),
                    'active' => $q->where('is_active', true)
                        ->where(static fn (Builder $sub) => $sub->whereNull('starts_at')->orWhere('starts_at', '<=', $now))
                        ->where(static fn (Builder $sub) => $sub->whereNull('ends_at')->orWhere('ends_at', '>=', $now))
                        ->where(static fn (Builder $sub) => $sub->whereNull('usage_limit')->orWhereColumn('used_count', '<', 'usage_limit')),
                    default => null,
                };
            });
    }

    /**
     * @return array{total: int, active: int, scheduled: int, total_redemptions: int}
     */
    public function getStats(): array
    {
        $total = Coupon::query()->count();
        $active = $this->applyFilters(Coupon::query(), ['status' => 'active'])->count();
        $scheduled = $this->applyFilters(Coupon::query(), ['status' => 'scheduled'])->count();
        $totalRedemptions = (int) Coupon::query()->sum('used_count');

        return [
            'total' => $total,
            'active' => $active,
            'scheduled' => $scheduled,
            'total_redemptions' => $totalRedemptions,
        ];
    }
}
