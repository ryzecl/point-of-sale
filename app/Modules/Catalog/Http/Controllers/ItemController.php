<?php

namespace App\Modules\Catalog\Http\Controllers;

use App\Http\Controllers\Controller;
use App\Modules\Catalog\Http\Requests\ItemStoreRequest;
use App\Modules\Catalog\Http\Resources\CategoryResource;
use App\Modules\Catalog\Http\Resources\ItemResource;
use App\Modules\Catalog\Models\Category;
use App\Modules\Catalog\Models\Item;
use App\Modules\Catalog\Services\ItemService;
use Illuminate\Http\Request;
use Illuminate\Support\Arr;
use Inertia\Inertia;

class ItemController extends Controller
{
    public function __construct(
        private readonly ItemService $itemService
    ) {}

    public function index(Request $request)
    {
        $filters = $request->only(['search', 'category_id', 'min_price', 'max_price', 'stock_status', 'is_active', 'is_low_stock', 'perPage']);
        $perPage = $request->integer('perPage', 25);

        $statsQuery = $this->itemService->applyFilters(
            Item::query(),
            Arr::except($filters, ['is_active', 'is_low_stock', 'stock_status']),
        );
        $stats = $this->itemService->getFilteredStats($statsQuery);

        $itemsQuery = $this->itemService->applyFilters(Item::with('category'), $filters);

        return Inertia::render('Catalog::items/Index', [
            'items' => ItemResource::collection($itemsQuery->paginate($perPage)->withQueryString()),
            'categories' => CategoryResource::collection(Category::all()),
            'stats' => $stats,
            'filters' => $filters,
        ]);
    }

    public function store(ItemStoreRequest $request)
    {
        $this->itemService->createItem($request->validated(), $request->file('img'));

        return back()->with('success', 'Item created successfully.');
    }

    public function update(ItemStoreRequest $request, Item $item)
    {
        $this->itemService->updateItem($item, $request->validated(), $request->file('img'));

        return back()->with('success', 'Item updated successfully.');
    }

    public function show(Item $item)
    {
        return Inertia::render('Catalog::items/Show', [
            'item' => new ItemResource($item->load('category')),
            'categories' => CategoryResource::collection(Category::all()),
        ]);
    }

    public function destroy(Item $item)
    {
        $item->delete();

        return back()->with('success', 'Item deleted successfully.');
    }
}
