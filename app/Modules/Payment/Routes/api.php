<?php

use App\Modules\Payment\Http\Controllers\PaymentWebhookController;
use Illuminate\Support\Facades\Route;

Route::middleware('api')->prefix('api')->group(function (): void {
    Route::post('/webhooks/payment/{provider}', [PaymentWebhookController::class, 'handle'])->name('webhooks.payment');
    Route::post('/webhook/midtrans', [PaymentWebhookController::class, 'handleMidtransLegacy'])->name('webhooks.midtrans.legacy');
});
