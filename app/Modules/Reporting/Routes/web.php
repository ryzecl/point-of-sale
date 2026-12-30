<?php

use App\Modules\Reporting\Http\Controllers\DashboardController;
use App\Modules\Reporting\Http\Controllers\ReportController;
use Illuminate\Support\Facades\Route;

Route::middleware(['web', 'auth', 'verified'])->group(function (): void {
    Route::get('dashboard', [DashboardController::class, 'index'])
        ->name('dashboard')
        ->middleware('permission:dashboard.view');
    Route::get('dashboard/chart-data', [DashboardController::class, 'chartData'])
        ->name('dashboard.chartData')
        ->middleware('permission:dashboard.view');

    Route::prefix('reports')
        ->middleware(['permission:report.view', 'module:sales_reports'])
        ->controller(ReportController::class)
        ->group(function (): void {
            Route::get('/sales', 'index')->name('reports.sales');
            Route::get('/export-sales', 'export')->name('reports.sales.export');
        });
});
