<?php

namespace App\Modules\Discounts\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class CouponRedemption extends Model
{
    public const STATUS_RESERVED = 'reserved';

    public const STATUS_CONFIRMED = 'confirmed';

    public const STATUS_RELEASED = 'released';

    protected $table = 'coupon_redemptions';

    protected $fillable = [
        'coupon_id',
        'order_id',
        'order_code',
        'coupon_code',
        'channel',
        'subtotal_amount',
        'discount_amount',
        'status',
        'confirmed_at',
        'released_at',
    ];

    protected function casts(): array
    {
        return [
            'order_id' => 'integer',
            'subtotal_amount' => 'decimal:2',
            'discount_amount' => 'decimal:2',
            'confirmed_at' => 'datetime',
            'released_at' => 'datetime',
        ];
    }

    public function coupon(): BelongsTo
    {
        return $this->belongsTo(Coupon::class);
    }
}
