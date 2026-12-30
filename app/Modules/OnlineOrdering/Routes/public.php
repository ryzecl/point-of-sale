<?php

use App\Modules\OnlineOrdering\Http\Controllers\Storefront\CatalogController;
use App\Modules\OnlineOrdering\Http\Controllers\Storefront\CheckoutController;
use App\Modules\OnlineOrdering\Http\Controllers\Storefront\GuestEmailController;
use App\Modules\OnlineOrdering\Http\Controllers\Storefront\GuestOrderController;
use App\Modules\OnlineOrdering\Http\Controllers\Storefront\TableMenuController;
use Illuminate\Support\Facades\Route;

Route::middleware(['web', 'module:online_ordering'])
    ->name('online-ordering.')
    ->group(function (): void {
        Route::get('/menu', [CatalogController::class, 'index'])->block(60, 30)->name('storefront.index');
        Route::get('/order/{token}', [TableMenuController::class, 'show'])->block(60, 30)->name('public.show');
        Route::get('/checkout', [CheckoutController::class, 'show'])
            ->middleware(['inertia.encrypt', 'cache.headers:private;no_store'])
            ->block(60, 30)->name('checkout.show');

        Route::prefix('guest-email')->controller(GuestEmailController::class)->group(function (): void {
            Route::post('/send', 'send')->middleware('throttle:guest-email-send')->block(60, 30)->name('email.send');
            Route::post('/verify', 'verify')->middleware('throttle:guest-email-verify')->block(60, 30)->name('email.verify');
            Route::post('/forget', 'forget')->block(60, 30)->name('email.forget');
        });

        Route::middleware('throttle:5,1')->group(function (): void {
            Route::post('/menu/order', [CheckoutController::class, 'store'])->block(60, 30)->name('storefront.store');
            Route::post('/order/{token}', [CheckoutController::class, 'storeForTable'])->block(60, 30)->name('public.store');
        });

        Route::prefix('my-orders')
            ->name('orders.')
            ->middleware(['inertia.encrypt', 'cache.headers:private;no_store'])
            ->controller(GuestOrderController::class)
            ->group(function (): void {
                Route::get('/', 'index')->block(60, 30)->name('index');
                Route::get('/{id}', 'show')->block(60, 30)->whereUuid('id')->name('show');
                Route::get('/{id}/success', 'success')->block(60, 30)->whereUuid('id')->name('success');
            });
    });
