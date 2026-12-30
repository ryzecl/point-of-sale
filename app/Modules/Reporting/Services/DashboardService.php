<?php

namespace App\Modules\Reporting\Services;

use App\Enums\OrderStatus;
use Carbon\CarbonInterface;
use Illuminate\Support\Carbon;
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

        $paidOrders = $this->paidOrdersQuery();

        return [
            'todayRevenue' => (float) (clone $paidOrders)->whereRaw('COALESCE(paid_at, created_at) BETWEEN ? AND ?', [$todayStart, $todayEnd])->sum('grand_total'),
            'thisMonthRevenue' => (float) (clone $paidOrders)->whereRaw('COALESCE(paid_at, created_at) BETWEEN ? AND ?', [$monthStart, $monthEnd])->sum('grand_total'),
            'totalOrdersToday' => (int) (clone $paidOrders)->whereRaw('COALESCE(paid_at, created_at) BETWEEN ? AND ?', [$todayStart, $todayEnd])->count(),
            'averageRevenue' => (float) ((clone $paidOrders)->avg('grand_total') ?? 0),
            'lowStockCount' => DB::table('items')
                ->whereNull('deleted_at')
                ->where('stock', '>', 0)
                ->whereColumn('stock', '<=', 'min_stock')
                ->count(),
            'outOfStockCount' => DB::table('items')
                ->whereNull('deleted_at')
                ->where('stock', '<=', 0)
                ->count(),
        ];
    }

    public function getChartAnalytics(string $period, CarbonInterface $date): array
    {
        $period = in_array($period, ['daily', 'weekly', 'monthly', 'yearly'], true) ? $period : 'daily';

        [$start, $end] = $this->getDateRange($period, $date);
        $paidStatuses = $this->paidStatusValues();

        $baseQuery = $this->paidOrdersQuery()->whereRaw('COALESCE(paid_at, created_at) BETWEEN ? AND ?', [$start, $end]);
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
            ->map(static fn ($item): array => [
                'method' => $item->method,
                'total' => (float) $item->total,
                'count' => (int) $item->count,
            ]);

        $topItems = DB::table('order_items')
            ->join('orders', 'orders.id', '=', 'order_items.order_id')
            ->join('items', 'items.id', '=', 'order_items.item_id')
            ->whereNull('order_items.deleted_at')
            ->whereNull('orders.deleted_at')
            ->whereNull('items.deleted_at')
            ->whereRaw('COALESCE(orders.paid_at, orders.created_at) BETWEEN ? AND ?', [$start, $end])
            ->whereIn('orders.status', $paidStatuses)
            ->selectRaw('items.name, items.img, SUM(order_items.quantity) as total_qty, SUM(order_items.total_price) as total_revenue')
            ->groupBy('items.id', 'items.name', 'items.img')
            ->orderByDesc('total_qty')
            ->limit(5)
            ->get()
            ->map(static fn ($item): array => [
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

        $recentOrders = DB::table('orders')
            ->whereNull('deleted_at')
            ->select(['id', 'customer_name', 'grand_total', 'status', 'created_at'])
            ->orderByDesc('created_at')
            ->limit(5)
            ->get()
            ->map(static fn ($order): array => [
                'id' => (int) $order->id,
                'customer_name' => $order->customer_name,
                'grand_total' => (float) $order->grand_total,
                'status' => $order->status,
                'created_at' => Carbon::parse($order->created_at)->diffForHumans(),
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

    private function paidOrdersQuery()
    {
        return DB::table('orders')
            ->whereNull('deleted_at')
            ->whereIn('status', $this->paidStatusValues());
    }

    /**
     * @return list<string>
     */
    private function paidStatusValues(): array
    {
        return array_map(
            static fn (OrderStatus $status): string => $status->value,
            OrderStatus::paidStatuses(),
        );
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
                'weekly' => 'date(COALESCE(paid_at, created_at)) as time_key',
                'monthly' => "CAST(strftime('%d', COALESCE(paid_at, created_at)) AS INTEGER) as time_key",
                'yearly' => "CAST(strftime('%m', COALESCE(paid_at, created_at)) AS INTEGER) as time_key",
                default => "CAST(strftime('%H', COALESCE(paid_at, created_at)) AS INTEGER) as time_key",
            };
        }

        return match ($period) {
            'weekly' => 'DATE(COALESCE(paid_at, created_at)) as time_key',
            'monthly' => 'DAY(COALESCE(paid_at, created_at)) as time_key',
            'yearly' => 'MONTH(COALESCE(paid_at, created_at)) as time_key',
            default => 'HOUR(COALESCE(paid_at, created_at)) as time_key',
        };
    }
}
