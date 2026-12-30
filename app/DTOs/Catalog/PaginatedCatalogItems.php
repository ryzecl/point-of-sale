<?php

namespace App\DTOs\Catalog;

readonly class PaginatedCatalogItems
{
    /**
     * @param  list<CatalogItemData>  $data
     * @param  array<string, string|null>  $links
     * @param  list<array{url: string|null, label: string, active: bool}>  $metaLinks
     */
    public function __construct(
        public array $data,
        public int $currentPage,
        public int $lastPage,
        public int $perPage,
        public int $total,
        public ?int $from = null,
        public ?int $to = null,
        public array $links = [],
        public array $metaLinks = [],
    ) {}

    /**
     * @return array{data: list<array<string, mixed>>, links: array<string, string|null>, meta: array{current_page: int, from: ?int, last_page: int, links: list<array{url: string|null, label: string, active: bool}>, per_page: int, to: ?int, total: int}}
     */
    public function toArray(): array
    {
        return [
            'data' => array_map(
                static fn (CatalogItemData $item): array => $item->toArray(),
                $this->data,
            ),
            'links' => $this->links,
            'meta' => [
                'current_page' => $this->currentPage,
                'from' => $this->from,
                'last_page' => $this->lastPage,
                'links' => $this->metaLinks,
                'per_page' => $this->perPage,
                'to' => $this->to,
                'total' => $this->total,
            ],
        ];
    }
}
