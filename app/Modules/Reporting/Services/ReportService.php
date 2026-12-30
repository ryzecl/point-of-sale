<?php

namespace App\Modules\Reporting\Services;

use App\Enums\OrderStatus;
use Illuminate\Database\Query\Builder;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\DB;

class ReportService
{
    public function buildBaseQuery(array $filters): Builder
    {
        $paidStatuses = array_map(
            static fn (OrderStatus $status): string => $status->value,
            OrderStatus::paidStatuses(),
        );

        return DB::table('orders')
            ->whereNull('orders.deleted_at')
            ->whereIn('orders.status', $paidStatuses)
            ->when(! empty($filters['start_date']), static function (Builder $query) use ($filters): void {
                $query->whereRaw('COALESCE(orders.paid_at, orders.created_at) >= ?', [$filters['start_date'].' 00:00:00']);
            })
            ->when(! empty($filters['end_date']), static function (Builder $query) use ($filters): void {
                $query->whereRaw('COALESCE(orders.paid_at, orders.created_at) <= ?', [$filters['end_date'].' 23:59:59']);
            })
            ->when(! empty($filters['payment_method']), static fn (Builder $query) => $query->where('orders.payment_method', $filters['payment_method']));
    }

    public function buildQuery(array $filters): Builder
    {
        return $this->buildBaseQuery($filters)
            ->leftJoin('users', 'users.id', '=', 'orders.user_id')
            ->select([
                'orders.*',
                'users.name as cashier_name',
                'users.email as cashier_email',
            ]);
    }

    /**
     * @return array<string, mixed>
     */
    public function getSummaryAndCharts(array $filters): array
    {
        $baseQuery = $this->buildBaseQuery($filters);

        $summaryRow = (clone $baseQuery)
            ->selectRaw('COUNT(*) as total_transactions, COALESCE(SUM(orders.grand_total), 0) as total_revenue, COALESCE(SUM(orders.discount), 0) as total_discount')
            ->first();

        $totalTransactions = (int) ($summaryRow->total_transactions ?? 0);
        $totalRevenue = (float) ($summaryRow->total_revenue ?? 0);
        $totalDiscount = (float) ($summaryRow->total_discount ?? 0);
        $averageTransaction = $totalTransactions > 0 ? $totalRevenue / $totalTransactions : 0;

        $isSqlite = DB::connection()->getDriverName() === 'sqlite';
        $hourExpression = $isSqlite
            ? "CAST(strftime('%H', COALESCE(orders.paid_at, orders.created_at)) AS INTEGER) as hour"
            : 'HOUR(COALESCE(orders.paid_at, orders.created_at)) as hour';
        $dateExpression = $isSqlite
            ? 'date(COALESCE(orders.paid_at, orders.created_at)) as date'
            : 'DATE(COALESCE(orders.paid_at, orders.created_at)) as date';

        $peakHours = (clone $baseQuery)
            ->selectRaw("{$hourExpression}, COUNT(*) as total")
            ->groupBy('hour')
            ->orderBy('hour')
            ->get();

        $paymentMethods = (clone $baseQuery)
            ->selectRaw('orders.payment_method, COUNT(*) as total')
            ->groupBy('orders.payment_method')
            ->get();

        $paymentRevenue = (clone $baseQuery)
            ->selectRaw('orders.payment_method, SUM(orders.grand_total) as total')
            ->groupBy('orders.payment_method')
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
        return $this->buildQuery($filters)->orderByRaw('COALESCE(orders.paid_at, orders.created_at) DESC')->get();
    }
}
