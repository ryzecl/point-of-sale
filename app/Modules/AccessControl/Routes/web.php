<?php

use App\Modules\AccessControl\Http\Controllers\RoleController;
use App\Modules\AccessControl\Http\Controllers\UserController;
use Illuminate\Support\Facades\Route;

Route::middleware(['web', 'auth', 'verified'])->group(function (): void {
    Route::prefix('roles')->controller(RoleController::class)->group(function (): void {
        Route::get('/', 'index')->name('roles.index')->middleware('permission:role.view');
        Route::post('/', 'store')->name('roles.store')->middleware('permission:role.create');
        Route::put('/{role}', 'update')->name('roles.update')->middleware('permission:role.update');
        Route::delete('/{role}', 'destroy')->name('roles.destroy')->middleware('permission:role.delete');
    });

    Route::prefix('users')->middleware('permission:user.view')->controller(UserController::class)->group(function (): void {
        Route::get('/', 'index')->name('users.index');
        Route::post('/', 'store')->name('users.store')->middleware('permission:user.create');
        Route::get('/{user}', 'show')->name('users.show');
        Route::put('/{user}', 'update')->name('users.update')->middleware('permission:user.update');
        Route::delete('/{user}', 'destroy')->name('users.destroy')->middleware('permission:user.delete');
    });
});
