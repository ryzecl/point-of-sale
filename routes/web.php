<?php

use App\Http\Controllers\HomeController;
use Illuminate\Support\Facades\Route;

Route::get('/', HomeController::class)->block(60, 30)->name('home');

require __DIR__.'/settings.php';
