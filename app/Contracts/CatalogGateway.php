<?php

namespace App\Contracts;

use App\DTOs\Catalog\CatalogCategoryData;
use App\DTOs\Catalog\CatalogItemData;
use App\DTOs\Catalog\PaginatedCatalogItems;
use App\DTOs\Catalog\ReservedItemLineData;

interface CatalogGateway
{
    /**
     * @param  array<string, mixed>  $filters
     */
    public function paginateActiveItems(array $filters, int $perPage): PaginatedCatalogItems;

    /**
     * @return list<CatalogItemData>
     */
    public function listActiveItems(): array;

    /**
     * @param  list<int>  $ids
     * @return list<CatalogItemData>
     */
    public function findActiveItemsByIds(array $ids): array;

    /**
     * @param  list<int>  $ids
     * @return list<int>
     */
    public function findActiveItemIds(array $ids): array;

    /**
     * @param  list<int>  $ids
     * @return array<int, CatalogItemData>
     */
    public function findItemsByIdsIncludingTrashed(array $ids): array;

    /**
     * @return list<CatalogCategoryData>
     */
    public function listCategories(): array;

    /**
     * Lock active items, validate stock, deduct quantities, and return reserved line data.
     * Must be called inside an active database transaction.
     *
     * @param  list<array{id: int, quantity: int}>  $lines
     * @return list<ReservedItemLineData>
     */
    public function reserveAndDeductStock(array $lines): array;

    /**
     * Lock items and restore deducted quantities.
     * Must be called inside an active database transaction.
     *
     * @param  list<array{id: int, quantity: int}>  $lines
     */
    public function restoreStock(array $lines): void;
}
