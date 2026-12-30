<?php

namespace App\Modules\Reporting\Http\Controllers;

use App\Http\Controllers\Controller;
use App\Modules\Reporting\Exports\SalesExport;
use App\Modules\Reporting\Http\Resources\SalesOrderResource;
use App\Modules\Reporting\Services\ReportService;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Maatwebsite\Excel\Facades\Excel;

class ReportController extends Controller
{
    public function __construct(
        private readonly ReportService $reportService
    ) {}

    private function normalizeFilters(Request $request): array
    {
        $filters = $request->only(['start_date', 'end_date', 'payment_method']);

        if (empty($filters['start_date'])) {
            $filters['start_date'] = now()->format('Y-m-d');
            $filters['end_date'] = now()->format('Y-m-d');
        }

        if (empty($filters['payment_method']) || $filters['payment_method'] === 'null') {
            $filters['payment_method'] = null;
        }

        return $filters;
    }

    public function index(Request $request)
    {
        $filters = $this->normalizeFilters($request);
        $report = $this->reportService->getSummaryAndCharts($filters);

        $orders = $this->reportService
            ->buildQuery($filters)
            ->orderByRaw('COALESCE(orders.paid_at, orders.created_at) DESC')
            ->paginate(15)
            ->withQueryString();

        return Inertia::render('Reporting::sales/Index', [
            'filters' => $filters,
            'summary' => $report['summary'],
            'charts' => $report['charts'],
            'orders' => SalesOrderResource::collection($orders),
        ]);
    }

    public function export(Request $request)
    {
        $filters = $this->normalizeFilters($request);
        $fileName = 'Sales_Report_'.now()->format('Ymd_His').'.xlsx';

        return Excel::download(
            new SalesExport($filters, $this->reportService),
            $fileName
        );
    }
}
