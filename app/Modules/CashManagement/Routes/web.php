<?php

use App\Modules\CashManagement\Http\Controllers\CashRegisterController;
use Illuminate\Support\Facades\Route;

Route::middleware(['web', 'auth', 'verified', 'module:cash_management'])
    ->prefix('cash-register')
    ->name('cash-register.')
    ->controller(CashRegisterController::class)
    ->group(function (): void {
        Route::get('/', 'index')->name('index')->middleware('permission:cash.shift.view');
        Route::post('/open', 'open')->name('open')->middleware('permission:cash.shift.open');
        Route::post('/movements', 'movement')->name('movements.store')->middleware('permission:cash.movement.manage');
        Route::post('/{shift}/close', 'close')->name('close')->middleware('permission:cash.shift.close');
    });
