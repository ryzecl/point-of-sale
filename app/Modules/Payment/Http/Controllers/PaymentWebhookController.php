<?php

namespace App\Modules\Payment\Http\Controllers;

use App\Contracts\OrderingGateway;
use App\Http\Controllers\Controller;
use App\Modules\Payment\Exceptions\PaymentWebhookSignatureException;
use App\Modules\Payment\Services\PaymentGatewayManager;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Log;

class PaymentWebhookController extends Controller
{
    public function __construct(
        private readonly PaymentGatewayManager $paymentGatewayManager,
        private readonly OrderingGateway $ordering,
    ) {}

    public function handle(Request $request, string $provider): JsonResponse
    {
        if (! $this->paymentGatewayManager->hasDriver($provider)) {
            return response()->json(['message' => 'Unknown payment provider'], 404);
        }

        try {
            $gateway = $this->paymentGatewayManager->driver($provider);
            $event = $gateway->parseWebhook($request);

            if ($event->isTestNotification) {
                Log::info('Payment Webhook Test Notification Verified', [
                    'provider' => $provider,
                    'order_code' => $event->orderCode,
                ]);

                return response()->json(['message' => 'Test notification verified'], 200);
            }

            $result = $this->ordering->handlePaymentWebhook($event);

            return response()->json(['message' => $result['message']], $result['status']);
        } catch (PaymentWebhookSignatureException $e) {
            Log::warning('Payment Webhook Signature Rejected: '.$e->getMessage(), [
                'provider' => $provider,
            ]);

            return response()->json(['message' => 'Invalid signature'], 403);
        } catch (\Throwable $e) {
            Log::error('Payment Webhook Error: '.$e->getMessage(), [
                'provider' => $provider,
            ]);

            return response()->json(['message' => 'Error'], 500);
        }
    }

    public function handleMidtransLegacy(Request $request): JsonResponse
    {
        return $this->handle($request, 'midtrans');
    }
}
