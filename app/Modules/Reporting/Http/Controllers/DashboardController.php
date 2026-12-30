<?php

namespace App\Modules\Reporting\Http\Controllers;

use App\Http\Controllers\Controller;
use App\Modules\Reporting\Services\DashboardService;
use Carbon\Carbon;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;

class DashboardController extends Controller
{
    public function __construct(
        private readonly DashboardService $dashboardService
    ) {}

    public function index()
    {
        return Inertia::render('Reporting::dashboard/Index', [
            'stats' => $this->dashboardService->getBasicStats(),
        ]);
    }

    public function chartData(Request $request): JsonResponse
    {
        $period = $request->string('period', 'daily')->toString();
        $date = Carbon::parse($request->input('date', today()));

        $analytics = $this->dashboardService->getChartAnalytics($period, $date);

        return response()->json($analytics);
    }
}
