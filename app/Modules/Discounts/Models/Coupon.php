<?php

namespace App\Modules\Discounts\Models;

use Carbon\CarbonInterface;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\SoftDeletes;

class Coupon extends Model
{
    use SoftDeletes;

    public const TYPE_FIXED = 'fixed';

    public const TYPE_PERCENT = 'percent';

    public const CHANNEL_ALL = 'all';

    public const CHANNEL_CASHIER = 'cashier';

    public const CHANNEL_ONLINE = 'online_ordering';

    protected $table = 'coupons';

    protected $fillable = [
        'code',
        'name',
        'description',
        'type',
        'value',
        'max_discount',
        'min_order_amount',
        'starts_at',
        'ends_at',
        'usage_limit',
        'used_count',
        'channel',
        'is_active',
    ];

    protected function casts(): array
    {
        return [
            'value' => 'decimal:2',
            'max_discount' => 'decimal:2',
            'min_order_amount' => 'decimal:2',
            'starts_at' => 'datetime',
            'ends_at' => 'datetime',
            'usage_limit' => 'integer',
            'used_count' => 'integer',
            'is_active' => 'boolean',
        ];
    }

    public function redemptions(): HasMany
    {
        return $this->hasMany(CouponRedemption::class);
    }

    public function computedStatus(?CarbonInterface $now = null): string
    {
        $now ??= now();

        if (! $this->is_active) {
            return 'inactive';
        }

        if ($this->ends_at !== null && $now->gt($this->ends_at)) {
            return 'expired';
        }

        if ($this->usage_limit !== null && $this->used_count >= $this->usage_limit) {
            return 'exhausted';
        }

        if ($this->starts_at !== null && $now->lt($this->starts_at)) {
            return 'scheduled';
        }

        return 'active';
    }
}
