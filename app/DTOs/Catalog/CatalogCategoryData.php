<?php

namespace App\DTOs\Catalog;

readonly class CatalogCategoryData
{
    public function __construct(
        public int $id,
        public string $catName,
        public ?string $description = null,
    ) {}

    /**
     * @return array{id: int, cat_name: string, description: ?string}
     */
    public function toArray(): array
    {
        return [
            'id' => $this->id,
            'cat_name' => $this->catName,
            'description' => $this->description,
        ];
    }
}
