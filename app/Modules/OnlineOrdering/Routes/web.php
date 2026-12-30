<?php

use App\Modules\OnlineOrdering\Http\Controllers\PublicMenuController;
use App\Modules\OnlineOrdering\Http\Controllers\PublicStorefrontController;
use App\Modules\OnlineOrdering\Http\Controllers\TableTokenController;
use Illuminate\Support\Facades\Route;

Route::middleware(['web', 'module:online_ordering'])->group(function (): void {
    Route::middleware(['auth', 'verified', 'permission:pos.access'])
        ->prefix('online-ordering/tables')
        ->name('online-ordering.tables.')
        ->controller(TableTokenController::class)
        ->group(function (): void {
            Route::get('/', 'index')->name('index');
            Route::post('/', 'store')->name('store');
            Route::patch('/{tableToken}/regenerate', 'regenerate')->name('regenerate');
            Route::patch('/{tableToken}/toggle', 'toggle')->name('toggle');
            Route::delete('/{tableToken}', 'destroy')->name('destroy');
        });

    Route::prefix('menu')
        ->name('online-ordering.storefront.')
        ->controller(PublicStorefrontController::class)
        ->group(function (): void {
            Route::get('/', 'index')->name('index');
            Route::post('/order', 'store')->middleware('throttle:30,1')->name('store');
        });

    Route::prefix('order')
        ->name('online-ordering.public.')
        ->controller(PublicMenuController::class)
        ->group(function (): void {
            Route::get('/{token}', 'show')->name('show');
            Route::post('/{token}', 'store')->middleware('throttle:30,1')->name('store');
        });
});
