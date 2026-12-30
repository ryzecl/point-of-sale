<?php

namespace App\Modules\Catalog\Services;

use App\Contracts\CatalogGateway;
use App\DTOs\Catalog\CatalogCategoryData;
use App\DTOs\Catalog\CatalogItemData;
use App\DTOs\Catalog\PaginatedCatalogItems;
use App\DTOs\Catalog\ReservedItemLineData;
use App\Modules\Catalog\Models\Category;
use App\Modules\Catalog\Models\Item;
use Illuminate\Support\Facades\Storage;
use Illuminate\Validation\ValidationException;

class CoreCatalogGateway implements CatalogGateway
{
    public function __construct(
        private readonly ItemService $itemService,
    ) {}

    public function paginateActiveItems(array $filters, int $perPage): PaginatedCatalogItems
    {
        $paginator = $this->itemService->applyFilters(
            Item::query()->with('category')->where('is_active', true),
            $filters,
        )
            ->orderBy('name')
            ->paginate($perPage)
            ->withQueryString();

        $items = array_map(
            fn (Item $item): CatalogItemData => $this->toItemData($item),
            $paginator->items(),
        );

        return new PaginatedCatalogItems(
            data: $items,
            currentPage: $paginator->currentPage(),
            lastPage: $paginator->lastPage(),
            perPage: $paginator->perPage(),
            total: $paginator->total(),
            from: $paginator->firstItem(),
            to: $paginator->lastItem(),
            links: [
                'first' => $paginator->url(1),
                'last' => $paginator->url($paginator->lastPage()),
                'prev' => $paginator->previousPageUrl(),
                'next' => $paginator->nextPageUrl(),
            ],
            metaLinks: array_values(array_map(
                static fn (array $link): array => [
                    'url' => $link['url'] ?? null,
                    'label' => (string) ($link['label'] ?? ''),
                    'active' => (bool) ($link['active'] ?? false),
                ],
                $paginator->linkCollection()->toArray(),
            )),
        );
    }

    public function listActiveItems(): array
    {
        return Item::query()
            ->with('category')
            ->where('is_active', true)
            ->orderBy('name')
            ->get()
            ->map(fn (Item $item): CatalogItemData => $this->toItemData($item))
            ->all();
    }

    public function findActiveItemsByIds(array $ids): array
    {
        if ($ids === []) {
            return [];
        }

        return Item::query()
            ->with('category')
            ->where('is_active', true)
            ->whereKey($ids)
            ->get()
            ->map(fn (Item $item): CatalogItemData => $this->toItemData($item))
            ->all();
    }

    public function findActiveItemIds(array $ids): array
    {
        if ($ids === []) {
            return [];
        }

        return Item::query()
            ->where('is_active', true)
            ->whereKey($ids)
            ->pluck('id')
            ->map(static fn ($id): int => (int) $id)
            ->all();
    }

    public function findItemsByIdsIncludingTrashed(array $ids): array
    {
        if ($ids === []) {
            return [];
        }

        $items = [];

        foreach (Item::withTrashed()->with('category')->whereKey($ids)->get() as $item) {
            $items[(int) $item->id] = $this->toItemData($item);
        }

        return $items;
    }

    public function listCategories(): array
    {
        return Category::query()
            ->orderBy('cat_name')
            ->get()
            ->map(static fn (Category $category): CatalogCategoryData => new CatalogCategoryData(
                id: (int) $category->id,
                catName: $category->cat_name,
                description: $category->description,
            ))
            ->all();
    }

    public function reserveAndDeductStock(array $lines): array
    {
        $reserved = [];

        foreach ($lines as $line) {
            // lockForUpdate prevents concurrent orders from overselling the same stock.
            $item = Item::query()
                ->where('is_active', true)
                ->lockForUpdate()
                ->findOrFail($line['id']);

            if ($item->stock < $line['quantity']) {
                throw ValidationException::withMessages([
                    'message' => "Insufficient stock for {$item->name}. Remaining: {$item->stock}",
                ]);
            }

            $item->decrement('stock', $line['quantity']);

            $reserved[] = new ReservedItemLineData(
                itemId: (int) $item->id,
                name: $item->name,
                price: (float) $item->price,
                quantity: (int) $line['quantity'],
            );
        }

        return $reserved;
    }

    public function restoreStock(array $lines): void
    {
        foreach ($lines as $line) {
            $item = Item::withTrashed()->lockForUpdate()->find($line['id']);

            if ($item !== null) {
                $item->increment('stock', $line['quantity']);
            }
        }
    }

    private function toItemData(Item $item): CatalogItemData
    {
        $imageUrl = $item->img;

        if ($item->img && ! filter_var($item->img, FILTER_VALIDATE_URL)) {
            $imageUrl = Storage::url($item->img);
        }

        $category = $item->relationLoaded('category') && $item->category !== null
            ? [
                'id' => (int) $item->category->id,
                'cat_name' => $item->category->cat_name,
            ]
            : null;

        return new CatalogItemData(
            id: (int) $item->id,
            name: $item->name,
            description: $item->description,
            price: (float) $item->price,
            stock: (int) $item->stock,
            minStock: (int) $item->min_stock,
            categoryId: (int) $item->category_id,
            category: $category,
            img: $imageUrl,
            isActive: (bool) $item->is_active,
            createdAt: $item->created_at?->format('Y-m-d H:i:s'),
            updatedAt: $item->updated_at?->format('Y-m-d H:i:s'),
        );
    }
}
