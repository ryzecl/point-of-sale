<?php

namespace App\Modules\Order\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\SoftDeletes;

class OrderItem extends Model
{
    use SoftDeletes;

    protected $table = 'order_items';

    protected $fillable = [
        'order_id',
        'item_id',
        'quantity',
        'price',
        'tax',
        'total_price',
    ];

    /**
     * Hydrated snapshot from CatalogGateway for resource serialization.
     *
     * @var array<string, mixed>|null
     */
    public ?array $catalogItem = null;

    public function order(): BelongsTo
    {
        return $this->belongsTo(Order::class);
    }
}
