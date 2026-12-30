<?php

namespace App\DTOs\Catalog;

readonly class ReservedItemLineData
{
    public function __construct(
        public int $itemId,
        public string $name,
        public float $price,
        public int $quantity,
    ) {}
}
