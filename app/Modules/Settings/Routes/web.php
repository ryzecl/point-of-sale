<?php

use App\Modules\Settings\Http\Controllers\AppSettingController;
use App\Modules\Settings\Http\Controllers\EmailSettingsController;
use Illuminate\Support\Facades\Route;

Route::middleware(['web', 'auth', 'verified'])->group(function (): void {
    Route::prefix('app-settings')->controller(AppSettingController::class)->group(function (): void {
        Route::get('/', 'index')
            ->name('app-settings.index')
            ->middleware('permission:setting.store.manage|setting.payment.manage|setting.modules.manage');
        Route::put('/store', 'updateStore')
            ->name('app-settings.store.update')
            ->middleware('permission:setting.store.manage');
        Route::put('/tax-order', 'updateTaxOrder')
            ->name('app-settings.tax-order.update')
            ->middleware('permission:setting.store.manage');
        Route::post('/payment', 'updatePayment')
            ->name('app-settings.payment.update')
            ->middleware('permission:setting.payment.manage');
        Route::post('/payment/test', 'testPaymentConnection')
            ->name('app-settings.payment.test')
            ->middleware('permission:setting.payment.manage');
        Route::put('/modules', 'updateModules')
            ->name('app-settings.modules.update')
            ->middleware('permission:setting.modules.manage');
    });

    Route::prefix('app-settings/email')
        ->name('app-settings.email.')
        ->middleware(['role:super_admin', 'permission:setting.modules.manage'])
        ->controller(EmailSettingsController::class)
        ->group(function (): void {
            Route::put('/', 'update')->name('update');
            Route::post('/test-connection', 'testConnection')
                ->middleware('throttle:3,1,smtp-test')
                ->name('test-connection');
            Route::post('/test-message', 'sendTestEmail')
                ->middleware('throttle:3,1,smtp-send')
                ->name('test-message');
        });
});
