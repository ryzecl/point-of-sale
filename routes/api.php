<?php

use App\Http\Controllers\PaymentWebhookController;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Route;

Route::get('/user', function (Request $request) {
    return $request->user();
})->middleware('auth:sanctum');

Route::post('/webhooks/payment/{provider}', [PaymentWebhookController::class, 'handle'])->name('webhooks.payment');
Route::post('/webhook/midtrans', [PaymentWebhookController::class, 'handleMidtransLegacy'])->name('webhooks.midtrans.legacy');
