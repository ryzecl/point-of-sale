<?php

namespace App\Services;

use App\Models\Order;
use Midtrans\Config;
use Midtrans\Notification;
use Midtrans\Snap;

class MidtransService
{
    public function __construct()
    {
        Config::$serverKey = config('midtrans.server_key');
        Config::$isProduction = config('midtrans.is_production');
        Config::$isSanitized = true;
        Config::$is3ds = true;
    }

    public function createSnapToken(Order $order): string
    {
        $itemDetails = $order->orderItems->map(function ($orderItem) {
            return [
                'id' => $orderItem->item_id,
                'price' => (int) $orderItem->price,
                'quantity' => $orderItem->quantity,
                'name' => $orderItem->item->name ?? 'Item #'.$orderItem->item_id,
            ];
        })->toArray();

        // Midtrans requires item_details sum to match gross_amount.
        $itemDetails[] = [
            'id' => 'TAX-PPN',
            'price' => (int) $order->tax,
            'quantity' => 1,
            'name' => 'PPN 10%',
        ];

        $params = [
            'transaction_details' => [
                'order_id' => $order->order_code,
                'gross_amount' => (int) $order->grand_total,
            ],
            'item_details' => $itemDetails,
            'customer_details' => [
                'first_name' => $order->user->name ?? 'Cashier',
                'email' => $order->user->email ?? 'cashier@gmail.com',
            ],
        ];

        return Snap::getSnapToken($params);
    }

    public function handleNotification(): Notification
    {
        return new Notification;
    }
}
