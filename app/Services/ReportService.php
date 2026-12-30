<?php

namespace App\Services;

use App\Models\Order;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\DB;

class ReportService
{
    public function buildQuery(array $filters): Builder
    {
        return Order::query()
            ->with('user')
            ->paid()
            ->when(! empty($filters['start_date']), function ($query) use ($filters) {
                $query->where('created_at', '>=', $filters['start_date'].' 00:00:00');
            })
            ->when(! empty($filters['end_date']), function ($query) use ($filters) {
                $query->where('created_at', '<=', $filters['end_date'].' 23:59:59');
            })
            ->when(! empty($filters['payment_method']), fn ($query) => $query->where('payment_method', $filters['payment_method']));
    }

    /**
     * @return array<string, mixed>
     */
    public function getSummaryAndCharts(array $filters): array
    {
        $baseQuery = $this->buildQuery($filters);

        $summaryRow = (clone $baseQuery)
            ->selectRaw('COUNT(*) as total_transactions, COALESCE(SUM(grand_total), 0) as total_revenue, COALESCE(SUM(discount), 0) as total_discount')
            ->first();

        $totalTransactions = (int) ($summaryRow->total_transactions ?? 0);
        $totalRevenue = (float) ($summaryRow->total_revenue ?? 0);
        $totalDiscount = (float) ($summaryRow->total_discount ?? 0);
        $averageTransaction = $totalTransactions > 0 ? $totalRevenue / $totalTransactions : 0;

        $isSqlite = DB::connection()->getDriverName() === 'sqlite';
        $hourExpression = $isSqlite
            ? "CAST(strftime('%H', created_at) AS INTEGER) as hour"
            : 'HOUR(created_at) as hour';
        $dateExpression = $isSqlite
            ? 'date(created_at) as date'
            : 'DATE(created_at) as date';

        $peakHours = (clone $baseQuery)
            ->selectRaw("{$hourExpression}, COUNT(*) as total")
            ->groupBy('hour')
            ->orderBy('hour')
            ->get();

        $paymentMethods = (clone $baseQuery)
            ->selectRaw('payment_method, COUNT(*) as total')
            ->groupBy('payment_method')
            ->get();

        $paymentRevenue = (clone $baseQuery)
            ->selectRaw('payment_method, SUM(grand_total) as total')
            ->groupBy('payment_method')
            ->get();

        $dailyTrend = (clone $baseQuery)
            ->selectRaw("{$dateExpression}, COUNT(*) as total")
            ->groupBy('date')
            ->orderBy('date')
            ->get();

        return [
            'summary' => [
                'totalTransactions' => $totalTransactions,
                'totalRevenue' => $totalRevenue,
                'totalDiscount' => $totalDiscount,
                'averageTransaction' => (float) $averageTransaction,
            ],
            'charts' => [
                'peakHours' => $peakHours,
                'paymentMethods' => $paymentMethods,
                'paymentRevenue' => $paymentRevenue,
                'dailyTrend' => $dailyTrend,
            ],
        ];
    }

    public function getExportOrders(array $filters): Collection
    {
        return $this->buildQuery($filters)->latest()->get();
    }
}
