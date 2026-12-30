<?php

namespace App\Modules\Order\Http\Controllers;

use App\Contracts\CatalogGateway;
use App\Http\Controllers\Controller;
use App\Modules\Order\Http\Resources\OrderResource;
use App\Modules\Order\Models\Order;
use App\Modules\Order\Services\OrderService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Arr;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\Auth;
use Inertia\Inertia;

class OrderController extends Controller
{
    public function __construct(
        private readonly OrderService $orderService,
        private readonly CatalogGateway $catalog,
    ) {}

    public function index(Request $request)
    {
        $perPage = $request->integer('perPage', 25);
        $filters = $request->only(['search', 'status', 'perPage', 'date', 'date_from', 'date_to', 'payment_method']);

        $statsQuery = $this->orderService->applyFilters(Order::query(), Arr::except($filters, ['status']));
        $stats = $this->orderService->getOrderStats($statsQuery);

        $ordersQuery = $this->orderService->applyFilters(Order::with(['user', 'orderItems']), $filters);
        $paginator = $ordersQuery->latestDeterministic()->paginate($perPage)->withQueryString();
        $this->hydrateCatalogItems($paginator->getCollection());

        return Inertia::render('Order::orders/Index', [
            'orders' => OrderResource::collection($paginator),
            'stats' => $stats,
            'filters' => $filters,
        ]);
    }

    public function show(Order $order)
    {
        $order->load(['user', 'orderItems']);
        $this->hydrateCatalogItems(collect([$order]));

        return Inertia::render('Order::orders/Show', [
            'order' => new OrderResource($order),
        ]);
    }

    public function updateStatus(Order $order)
    {
        if (! $this->orderService->updateStatus($order, Auth::user())) {
            return back()->with('error', 'You are not allowed to perform this status transition.');
        }

        return back()->with('success', 'Order status updated successfully.');
    }

    public function cancel(Order $order)
    {
        if (! $this->orderService->cancelOrder($order)) {
            return back()->with('error', 'Only pending orders can be cancelled.');
        }

        return back()->with('success', 'Order cancelled successfully.');
    }

    public function receipt(Order $order): JsonResponse
    {
        return response()->json($this->orderService->formatReceiptPayload($order));
    }

    /**
     * @param  Collection<int, Order>  $orders
     */
    private function hydrateCatalogItems(Collection $orders): void
    {
        $itemIds = $orders
            ->flatMap(static fn (Order $order) => $order->orderItems->pluck('item_id'))
            ->map(static fn ($id): int => (int) $id)
            ->unique()
            ->values()
            ->all();

        $catalogItems = $this->catalog->findItemsByIdsIncludingTrashed($itemIds);

        foreach ($orders as $order) {
            foreach ($order->orderItems as $orderItem) {
                $dto = $catalogItems[(int) $orderItem->item_id] ?? null;
                $orderItem->catalogItem = $dto?->toArray();
            }
        }
    }
}
