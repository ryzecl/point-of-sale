<?php

namespace App\Modules\Discounts\Listeners;

use App\Events\OrderPaid;
use App\Modules\Discounts\Models\CouponRedemption;
use Illuminate\Support\Facades\DB;

class ConfirmCouponRedemptionListener
{
    public function handle(OrderPaid $event): void
    {
        DB::transaction(static function () use ($event): void {
            $redemption = CouponRedemption::query()
                ->where('order_id', $event->orderId)
                ->where('status', CouponRedemption::STATUS_RESERVED)
                ->lockForUpdate()
                ->first();

            if ($redemption === null) {
                return;
            }

            $redemption->update([
                'status' => CouponRedemption::STATUS_CONFIRMED,
                'confirmed_at' => now(),
            ]);
        });
    }
}
