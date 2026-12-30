<?php

use App\Modules\Order\Http\Controllers\OfflineOrderController;
use App\Modules\Order\Http\Controllers\OrderController;
use Illuminate\Support\Facades\Route;

Route::middleware(['web', 'auth', 'verified'])->group(function (): void {
    Route::prefix('cashier')->middleware('permission:pos.access')->controller(OfflineOrderController::class)->group(function (): void {
        Route::get('/', 'index')->name('cashier.index');
        Route::post('/', 'store')->name('cashier.store');
    });

    Route::prefix('orders')->middleware('permission:order.access')->controller(OrderController::class)->group(function (): void {
        Route::get('/', 'index')->name('orders.index');
        Route::get('/{order}', 'show')->name('orders.show');
        Route::get('/{order}/receipt', 'receipt')->name('orders.receipt');
        Route::post('/{order}/status', 'updateStatus')->name('orders.updateStatus');
        Route::post('/{order}/cancel', 'cancel')->name('orders.cancel');
    });
});
