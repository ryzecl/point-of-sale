<?php

namespace App\Modules\Reporting\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class SalesOrderResource extends JsonResource
{
    /**
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        return [
            'id' => (int) $this->id,
            'order_code' => $this->order_code,
            'customer_name' => $this->customer_name,
            'user_id' => $this->user_id !== null ? (int) $this->user_id : null,
            'user' => $this->cashier_name !== null ? [
                'id' => (int) $this->user_id,
                'name' => $this->cashier_name,
                'email' => $this->cashier_email,
            ] : null,
            'discount' => (float) $this->discount,
            'subtotal' => (float) $this->subtotal,
            'tax_rate' => (float) ($this->tax_rate ?? 0.10),
            'tax' => (float) $this->tax,
            'grand_total' => (float) $this->grand_total,
            'status' => $this->status,
            'table_number' => (int) $this->table_number,
            'payment_method' => $this->payment_method,
            'payment_provider' => $this->payment_provider,
            'payment_reference' => $this->payment_reference,
            'payment_amount' => (float) $this->payment_amount,
            'change_amount' => (float) $this->change_amount,
            'note' => $this->note,
            'created_at' => $this->created_at,
            'updated_at' => $this->updated_at,
        ];
    }
}
