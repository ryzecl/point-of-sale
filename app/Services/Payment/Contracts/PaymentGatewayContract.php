<?php

namespace App\Services\Payment\Contracts;

use App\Models\Order;
use App\Services\Payment\DTOs\NormalizedPaymentWebhook;
use App\Services\Payment\DTOs\PaymentCheckoutResult;
use Illuminate\Http\Request;

interface PaymentGatewayContract
{
    public function key(): string;

    public function label(): string;

    public function description(): string;

    public function supportsWebhooks(): bool;

    public function isConfigured(): bool;

    public function createPayment(Order $order): PaymentCheckoutResult;

    public function parseWebhook(Request $request): NormalizedPaymentWebhook;

    /**
     * Public configuration safe to send to frontend clients.
     *
     * @return array<string, mixed>
     */
    public function getClientConfig(): array;

    /**
     * @return array{ok: bool, message: string}
     */
    public function testConnection(): array;
}
