<?php

use App\Modules\OnlineOrdering\Http\Controllers\Admin\TableTokenController;
use Illuminate\Support\Facades\Route;

Route::middleware(['web', 'module:online_ordering', 'auth', 'verified', 'permission:pos.access'])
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
