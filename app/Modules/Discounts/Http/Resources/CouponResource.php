<?php

namespace App\Modules\Discounts\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class CouponResource extends JsonResource
{
    /**
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'code' => $this->code,
            'name' => $this->name,
            'description' => $this->description,
            'type' => $this->type,
            'value' => (float) $this->value,
            'max_discount' => $this->max_discount !== null ? (float) $this->max_discount : null,
            'min_order_amount' => $this->min_order_amount !== null ? (float) $this->min_order_amount : null,
            'starts_at' => $this->starts_at?->toISOString(),
            'ends_at' => $this->ends_at?->toISOString(),
            'starts_at_input' => $this->starts_at?->format('Y-m-d\TH:i'),
            'ends_at_input' => $this->ends_at?->format('Y-m-d\TH:i'),
            'usage_limit' => $this->usage_limit !== null ? (int) $this->usage_limit : null,
            'used_count' => (int) $this->used_count,
            'channel' => $this->channel,
            'is_active' => (bool) $this->is_active,
            'computed_status' => $this->computedStatus(),
            'created_at' => $this->created_at?->toISOString(),
        ];
    }
}
