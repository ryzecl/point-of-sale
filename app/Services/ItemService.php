<?php

namespace App\Services;

use App\Models\Item;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Support\Facades\Storage;

class ItemService
{
    public function applyFilters(Builder $query, array $filters): Builder
    {
        return $query
            ->when($filters['search'] ?? null, function ($q, $search) {
                $q->where(function ($sub) use ($search) {
                    $sub->where('name', 'like', "%{$search}%")
                        ->orWhere('description', 'like', "%{$search}%");
                });
            })
            ->when($filters['category_id'] ?? null, fn ($q, $id) => $q->where('category_id', $id))
            ->when($filters['min_price'] ?? null, fn ($q, $price) => $q->where('price', '>=', $price))
            ->when($filters['max_price'] ?? null, fn ($q, $price) => $q->where('price', '<=', $price))
            ->when($filters['stock_status'] ?? null, function ($q, $status) {
                if ($status === 'available') {
                    $q->where('stock', '>', 0);
                } elseif ($status === 'out_of_stock') {
                    $q->where('stock', '<=', 0);
                }
            })
            ->when($filters['is_low_stock'] ?? null, function ($q) {
                $q->whereColumn('stock', '<=', 'min_stock');
            })
            ->when(isset($filters['is_active']), function ($q) use ($filters) {
                $q->where('is_active', $filters['is_active']);
            });
    }

    /**
     * @return array{totalItemStats: int, total: int, active: int, inactive: int, low_stock: int}
     */
    public function getFilteredStats(Builder $query): array
    {
        $row = (clone $query)
            ->selectRaw('COUNT(*) as total')
            ->selectRaw('SUM(CASE WHEN is_active = 1 THEN 1 ELSE 0 END) as active')
            ->selectRaw('SUM(CASE WHEN is_active = 0 THEN 1 ELSE 0 END) as inactive')
            ->selectRaw('SUM(CASE WHEN stock <= min_stock THEN 1 ELSE 0 END) as low_stock')
            ->first();

        return [
            'totalItemStats' => Item::count(),
            'total' => (int) ($row->total ?? 0),
            'active' => (int) ($row->active ?? 0),
            'inactive' => (int) ($row->inactive ?? 0),
            'low_stock' => (int) ($row->low_stock ?? 0),
        ];
    }

    public function createItem(array $data, $image = null): Item
    {
        if ($image) {
            $data['img'] = $image->store('items', 'public');
        }

        return Item::create($data);
    }

    public function updateItem(Item $item, array $data, $image = null): bool
    {
        if ($image) {
            if ($item->img && Storage::disk('public')->exists($item->img)) {
                Storage::disk('public')->delete($item->img);
            }
            $data['img'] = $image->store('items', 'public');
        }

        return $item->update($data);
    }
}
