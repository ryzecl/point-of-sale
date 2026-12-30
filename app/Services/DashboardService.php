<?php

namespace App\Services;

use App\Enums\OrderStatus;
use App\Models\Item;
use App\Models\Order;
use App\Models\OrderItem;
use Carbon\CarbonInterface;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\DB;

class DashboardService
{
    public function getBasicStats(): array
    {
        $now = now();
        $todayStart = $now->copy()->startOfDay();
        $todayEnd = $now->copy()->endOfDay();
        $monthStart = $now->copy()->startOfMonth();
        $monthEnd = $now->copy()->endOfMonth();

        $paidOrders = Order::paid();

        return [
            'todayRevenue' => (float) (clone $paidOrders)->whereBetween('created_at', [$todayStart, $todayEnd])->sum('grand_total'),
            'thisMonthRevenue' => (float) (clone $paidOrders)->whereBetween('created_at', [$monthStart, $monthEnd])->sum('grand_total'),
            'totalOrdersToday' => (int) (clone $paidOrders)->whereBetween('created_at', [$todayStart, $todayEnd])->count(),
            'averageRevenue' => (float) ((clone $paidOrders)->average('grand_total') ?? 0),
            'lowStockCount' => Item::where('stock', '>', 0)->whereColumn('stock', '<=', 'min_stock')->count(),
            'outOfStockCount' => Item::where('stock', 0)->count(),
        ];
    }

    public function getChartAnalytics(string $period, CarbonInterface $date): array
    {
        $period = in_array($period, ['daily', 'weekly', 'monthly', 'yearly'], true) ? $period : 'daily';

        [$start, $end] = $this->getDateRange($period, $date);

        $baseQuery = Order::paid()->whereBetween('created_at', [$start, $end]);

        $selectRaw = $this->getTrendSelectRaw($period);

        $trendRaw = (clone $baseQuery)
            ->selectRaw("{$selectRaw}, SUM(grand_total) as revenue, COUNT(*) as orders")
            ->groupByRaw('time_key')
            ->orderByRaw('time_key')
            ->get()
            ->keyBy('time_key');

        $trendData = $this->fillTimeSlots($period, $start, $trendRaw);

        $paymentDistribution = (clone $baseQuery)
            ->selectRaw('payment_method as method, SUM(grand_total) as total, COUNT(*) as count')
            ->groupBy('payment_method')
            ->get()
            ->map(fn ($item) => [
                'method' => $item->method,
                'total' => (float) $item->total,
                'count' => (int) $item->count,
            ]);

        $topItems = OrderItem::query()
            ->join('orders', 'orders.id', '=', 'order_items.order_id')
            ->join('items', 'items.id', '=', 'order_items.item_id')
            ->whereBetween('orders.created_at', [$start, $end])
            ->whereIn('orders.status', array_map(fn (OrderStatus $s) => $s->value, OrderStatus::paidStatuses()))
            ->selectRaw('items.name, items.img, SUM(order_items.quantity) as total_qty, SUM(order_items.total_price) as total_revenue')
            ->groupBy('items.id', 'items.name', 'items.img')
            ->orderByDesc('total_qty')
            ->limit(5)
            ->get()
            ->map(fn ($item) => [
                'name' => $item->name,
                'img' => $item->img ? asset('storage/'.$item->img) : null,
                'total_qty' => (int) $item->total_qty,
                'total_revenue' => (float) $item->total_revenue,
            ]);

        $summaryRow = (clone $baseQuery)
            ->selectRaw('COALESCE(SUM(grand_total), 0) as total_revenue, COUNT(*) as total_orders, COALESCE(AVG(grand_total), 0) as avg_order_value')
            ->first();

        $summary = [
            'totalRevenue' => (float) ($summaryRow->total_revenue ?? 0),
            'totalOrders' => (int) ($summaryRow->total_orders ?? 0),
            'avgOrderValue' => (float) round((float) ($summaryRow->avg_order_value ?? 0)),
        ];

        $recentOrders = Order::query()
            ->select('id', 'customer_name', 'grand_total', 'status', 'created_at')
            ->orderByDesc('created_at')
            ->limit(5)
            ->get()
            ->map(fn ($order) => [
                'id' => $order->id,
                'customer_name' => $order->customer_name,
                'grand_total' => (float) $order->grand_total,
                'status' => $order->status instanceof OrderStatus ? $order->status->value : $order->status,
                'created_at' => $order->created_at->diffForHumans(),
            ]);

        return [
            'trendData' => $trendData,
            'paymentDistribution' => $paymentDistribution,
            'topItems' => $topItems,
            'recentOrders' => $recentOrders,
            'summary' => $summary,
            'meta' => [
                'period' => $period,
                'date' => $date->toDateString(),
                'from' => $start->toDateString(),
                'to' => $end->toDateString(),
                'rangeStart' => $start->toDateTimeString(),
                'rangeEnd' => $end->toDateTimeString(),
            ],
        ];
    }

    /**
     * @return array{0: CarbonInterface, 1: CarbonInterface}
     */
    private function getDateRange(string $period, CarbonInterface $date): array
    {
        return match ($period) {
            'weekly' => [$date->copy()->startOfWeek(), $date->copy()->endOfWeek()],
            'monthly' => [$date->copy()->startOfMonth(), $date->copy()->endOfMonth()],
            'yearly' => [$date->copy()->startOfYear(), $date->copy()->endOfYear()],
            default => [$date->copy()->startOfDay(), $date->copy()->endOfDay()],
        };
    }

    private function fillTimeSlots(string $period, CarbonInterface $start, Collection $data): array
    {
        $slots = [];
        $dayNames = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
        $monthNames = ['', 'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

        switch ($period) {
            case 'weekly':
                for ($d = 0; $d < 7; $d++) {
                    $currentDate = $start->copy()->addDays($d);
                    $row = $data->get($currentDate->toDateString());
                    $slots[] = [
                        'label' => $dayNames[$currentDate->dayOfWeek],
                        'revenue' => (float) ($row->revenue ?? 0),
                        'orders' => (int) ($row->orders ?? 0),
                    ];
                }
                break;

            case 'monthly':
                for ($d = 1; $d <= $start->daysInMonth; $d++) {
                    $row = $data->get($d);
                    $slots[] = [
                        'label' => (string) $d,
                        'revenue' => (float) ($row->revenue ?? 0),
                        'orders' => (int) ($row->orders ?? 0),
                    ];
                }
                break;

            case 'yearly':
                for ($m = 1; $m <= 12; $m++) {
                    $row = $data->get($m);
                    $slots[] = [
                        'label' => $monthNames[$m],
                        'revenue' => (float) ($row->revenue ?? 0),
                        'orders' => (int) ($row->orders ?? 0),
                    ];
                }
                break;

            default:
                for ($h = 0; $h < 24; $h++) {
                    $row = $data->get($h);
                    $slots[] = [
                        'label' => sprintf('%02d:00', $h),
                        'revenue' => (float) ($row->revenue ?? 0),
                        'orders' => (int) ($row->orders ?? 0),
                    ];
                }
                break;
        }

        return $slots;
    }

    private function getTrendSelectRaw(string $period): string
    {
        if (DB::connection()->getDriverName() === 'sqlite') {
            return match ($period) {
                'weekly' => 'date(created_at) as time_key',
                'monthly' => "CAST(strftime('%d', created_at) AS INTEGER) as time_key",
                'yearly' => "CAST(strftime('%m', created_at) AS INTEGER) as time_key",
                default => "CAST(strftime('%H', created_at) AS INTEGER) as time_key",
            };
        }

        return match ($period) {
            'weekly' => 'DATE(created_at) as time_key',
            'monthly' => 'DAY(created_at) as time_key',
            'yearly' => 'MONTH(created_at) as time_key',
            default => 'HOUR(created_at) as time_key',
        };
    }
}
