<?php

namespace App\Http\Controllers;

use App\Http\Resources\OrderResource;
use App\Models\Order;
use App\Services\OrderService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Arr;
use Illuminate\Support\Facades\Auth;
use Inertia\Inertia;

class OrderController extends Controller
{
    public function __construct(
        private readonly OrderService $orderService
    ) {}

    public function index(Request $request)
    {
        $perPage = $request->integer('perPage', 25);
        $filters = $request->only(['search', 'status', 'perPage', 'date', 'date_from', 'date_to', 'payment_method']);

        $statsQuery = $this->orderService->applyFilters(Order::query(), Arr::except($filters, ['status']));
        $stats = $this->orderService->getOrderStats($statsQuery);

        $ordersQuery = $this->orderService->applyFilters(Order::with(['user', 'orderItems.item']), $filters);

        return Inertia::render('order/Index', [
            'orders' => OrderResource::collection($ordersQuery->latestDeterministic()->paginate($perPage)->withQueryString()),
            'stats' => $stats,
            'filters' => $filters,
        ]);
    }

    public function show(Order $order)
    {
        return Inertia::render('order/Show', [
            'order' => new OrderResource($order->load(['user', 'orderItems.item'])),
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
}
