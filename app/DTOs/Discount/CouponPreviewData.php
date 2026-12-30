<?php

namespace App\DTOs\Discount;

readonly class CouponPreviewData
{
    public function __construct(
        public bool $valid,
        public string $message,
        public ?string $code = null,
        public ?string $name = null,
        public ?string $type = null,
        public float $value = 0.0,
        public ?float $maxDiscount = null,
        public ?float $minOrderAmount = null,
        public float $discountAmount = 0.0,
    ) {}

    /**
     * @return array<string, mixed>
     */
    public function toArray(): array
    {
        return [
            'valid' => $this->valid,
            'message' => $this->message,
            'code' => $this->code,
            'name' => $this->name,
            'type' => $this->type,
            'value' => $this->value,
            'maxDiscount' => $this->maxDiscount,
            'minOrderAmount' => $this->minOrderAmount,
            'discountAmount' => $this->discountAmount,
        ];
    }
}
