<?php

namespace App\Modules\Order\Models;

use App\Enums\OrderStatus;
use App\Models\User;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\SoftDeletes;

class Order extends Model
{
    use SoftDeletes;

    protected $table = 'orders';

    protected $fillable = [
        'order_code',
        'customer_name',
        'user_id',
        'cash_shift_id',
        'discount',
        'coupon_code',
        'subtotal',
        'tax_rate',
        'tax',
        'grand_total',
        'status',
        'paid_at',
        'table_number',
        'payment_method',
        'payment_provider',
        'payment_reference',
        'payment_payload',
        'payment_amount',
        'change_amount',
        'note',
        'snap_token',
        'midtrans_transaction_id',
    ];

    protected function casts(): array
    {
        return [
            'status' => OrderStatus::class,
            'paid_at' => 'datetime',
            'discount' => 'decimal:2',
            'subtotal' => 'decimal:2',
            'tax_rate' => 'decimal:4',
            'tax' => 'decimal:2',
            'grand_total' => 'decimal:2',
            'payment_payload' => 'array',
            'payment_amount' => 'decimal:2',
            'change_amount' => 'decimal:2',
        ];
    }

    public function scopePaid(Builder $query): Builder
    {
        return $query->whereIn('status', OrderStatus::paidStatuses());
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class)->withTrashed();
    }

    public function orderItems(): HasMany
    {
        return $this->hasMany(OrderItem::class);
    }
}
