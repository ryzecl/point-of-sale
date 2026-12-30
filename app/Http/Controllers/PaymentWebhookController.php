<?php

namespace App\Http\Controllers;

use App\Services\OrderService;
use App\Services\Payment\Exceptions\PaymentWebhookSignatureException;
use App\Services\Payment\PaymentGatewayManager;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Log;

class PaymentWebhookController extends Controller
{
    public function __construct(
        private readonly PaymentGatewayManager $paymentGatewayManager,
        private readonly OrderService $orderService,
    ) {}

    public function handle(Request $request, string $provider): JsonResponse
    {
        if (! $this->paymentGatewayManager->hasDriver($provider)) {
            return response()->json(['message' => 'Unknown payment provider'], 404);
        }

        try {
            $gateway = $this->paymentGatewayManager->driver($provider);
            $event = $gateway->parseWebhook($request);
            $result = $this->orderService->handlePaymentWebhook($event);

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
