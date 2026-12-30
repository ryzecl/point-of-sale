<?php

use App\Modules\Discounts\Http\Controllers\Admin\CouponController;
use App\Modules\Discounts\Http\Controllers\CouponPreviewController;
use Illuminate\Support\Facades\Route;

Route::middleware(['web', 'auth', 'verified', 'module:discounts', 'permission:discount.manage'])
    ->prefix('discounts')
    ->name('discounts.')
    ->controller(CouponController::class)
    ->group(function (): void {
        Route::get('/', 'index')->name('index');
        Route::post('/', 'store')->name('store');
        Route::put('/{coupon}', 'update')->name('update');
        Route::patch('/{coupon}/toggle', 'toggle')->name('toggle');
        Route::delete('/{coupon}', 'destroy')->name('destroy');
    });

Route::middleware(['web', 'module:discounts', 'throttle:30,1'])
    ->post('/discounts/preview', CouponPreviewController::class)
    ->name('discounts.preview');
