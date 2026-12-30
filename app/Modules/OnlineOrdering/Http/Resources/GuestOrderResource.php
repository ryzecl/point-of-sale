<?php

namespace App\Modules\OnlineOrdering\Http\Resources;

use App\DTOs\Ordering\OrderDetailData;
use App\DTOs\Ordering\OrderLineItemData;
use App\DTOs\Ordering\OrderSummaryData;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class GuestOrderResource extends JsonResource
{
    public function __construct(
        private readonly OrderSummaryData|OrderDetailData $order,
        private readonly string $publicId,
    ) {
        parent::__construct($order);
    }

    /** @return array<string, mixed> */
    public function toArray(Request $request): array
    {
        $payload = [
            'id' => $this->publicId,
            'orderCode' => $this->order->orderCode,
            'status' => $this->order->status->value,
            'createdAt' => $this->order->createdAt->toIso8601String(),
            'grandTotal' => $this->order->grandTotal,
            'tableNumber' => $this->order->tableNumber,
            'paymentMethod' => $this->order->paymentMethod,
        ];

        if ($this->order instanceof OrderDetailData) {
            $payload['subtotal'] = $this->order->subtotal;
            $payload['discount'] = $this->order->discount;
            $payload['couponCode'] = $this->order->couponCode;
            $payload['tax'] = $this->order->tax;
            $payload['items'] = array_map(
                static fn (OrderLineItemData $item): array => [
                    'name' => $item->name,
                    'quantity' => $item->quantity,
                    'price' => $item->price,
                    'total' => $item->totalPrice,
                ],
                $this->order->items,
            );
        }

        return $payload;
    }
}
