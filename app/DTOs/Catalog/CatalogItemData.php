<?php

namespace App\DTOs\Catalog;

readonly class CatalogItemData
{
    /**
     * @param  array{id: int, cat_name: string}|null  $category
     */
    public function __construct(
        public int $id,
        public string $name,
        public ?string $description,
        public float $price,
        public int $stock,
        public int $minStock,
        public int $categoryId,
        public ?array $category,
        public ?string $img,
        public bool $isActive,
        public ?string $createdAt = null,
        public ?string $updatedAt = null,
    ) {}

    /**
     * @return array<string, mixed>
     */
    public function toArray(): array
    {
        return [
            'id' => $this->id,
            'name' => $this->name,
            'description' => $this->description,
            'price' => $this->price,
            'stock' => $this->stock,
            'min_stock' => $this->minStock,
            'category_id' => $this->categoryId,
            'category' => $this->category,
            'img' => $this->img,
            'is_active' => $this->isActive,
            'created_at' => $this->createdAt,
            'updated_at' => $this->updatedAt,
        ];
    }
}
