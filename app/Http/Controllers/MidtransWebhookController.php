<?php

namespace App\Http\Controllers;

use App\Services\MidtransService;
use App\Services\OrderService;
use Illuminate\Http\JsonResponse;
use Illuminate\Support\Facades\Log;

class MidtransWebhookController extends Controller
{
    public function __construct(
        private readonly MidtransService $midtransService,
        private readonly OrderService $orderService
    ) {}

    public function handle(): JsonResponse
    {
        try {
            $notification = $this->midtransService->handleNotification();
            $result = $this->orderService->handleMidtransWebhook($notification);

            return response()->json(['message' => $result['message']], $result['status']);
        } catch (\Throwable $e) {
            Log::error('Midtrans Webhook Error: '.$e->getMessage());

            return response()->json(['message' => 'Error'], 500);
        }
    }
}
