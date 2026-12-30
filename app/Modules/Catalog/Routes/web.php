<?php

use App\Modules\Catalog\Http\Controllers\CategoryController;
use App\Modules\Catalog\Http\Controllers\ItemController;
use Illuminate\Support\Facades\Route;

Route::middleware(['web', 'auth', 'verified'])->group(function (): void {
    Route::prefix('categories')->controller(CategoryController::class)->group(function (): void {
        Route::get('/', 'index')->name('categories.index')->middleware('permission:category.view');
        Route::post('/', 'store')->name('categories.store')->middleware('permission:category.create');
        Route::put('/{category}', 'update')->name('categories.update')->middleware('permission:category.update');
        Route::delete('/{category}', 'destroy')->name('categories.destroy')->middleware('permission:category.delete');
    });

    Route::prefix('items')->controller(ItemController::class)->group(function (): void {
        Route::get('/', 'index')->name('items.index')->middleware('permission:item.view');
        Route::post('/', 'store')->name('items.store')->middleware('permission:item.create');
        Route::get('/{item}', 'show')->name('items.show')->middleware('permission:item.view');
        Route::put('/{item}', 'update')->name('items.update')->middleware('permission:item.update');
        Route::delete('/{item}', 'destroy')->name('items.destroy')->middleware('permission:item.delete');
    });
});
