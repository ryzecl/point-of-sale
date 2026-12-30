<?php

use App\Modules\OnlineOrdering\Http\Controllers\PublicMenuController;
use App\Modules\OnlineOrdering\Http\Controllers\PublicStorefrontController;
use App\Modules\OnlineOrdering\Http\Controllers\TableTokenController;
use Illuminate\Support\Facades\Route;

Route::middleware(['web', 'module:online_ordering'])->group(function (): void {
    Route::middleware(['auth', 'verified', 'permission:pos.access'])
        ->prefix('online-ordering')
        ->name('online-ordering.')
        ->controller(TableTokenController::class)
        ->group(function (): void {
            Route::get('/tables', 'index')->name('tables.index');
            Route::post('/tables', 'store')->name('tables.store');
            Route::patch('/tables/{tableToken}/regenerate', 'regenerate')->name('tables.regenerate');
            Route::patch('/tables/{tableToken}/toggle', 'toggle')->name('tables.toggle');
            Route::delete('/tables/{tableToken}', 'destroy')->name('tables.destroy');
            Route::post('/pin/rotate', 'rotatePin')->name('pin.rotate');
        });

    Route::prefix('menu')
        ->name('online-ordering.storefront.')
        ->controller(PublicStorefrontController::class)
        ->group(function (): void {
            Route::get('/', 'index')->name('index');
            Route::post('/order', 'store')->middleware('throttle:5,1')->name('store');
        });

    Route::prefix('order')
        ->name('online-ordering.public.')
        ->controller(PublicMenuController::class)
        ->group(function (): void {
            Route::get('/{token}', 'show')->name('show');
            Route::post('/{token}', 'store')->middleware('throttle:5,1')->name('store');
        });
});
