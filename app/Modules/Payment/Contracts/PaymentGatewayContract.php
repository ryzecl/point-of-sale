<?php

namespace App\Modules\Payment\Contracts;

use App\DTOs\Payment\NormalizedPaymentWebhook;
use App\DTOs\Payment\PaymentCheckoutResult;
use App\DTOs\Payment\PaymentOrderData;
use Illuminate\Http\Request;

interface PaymentGatewayContract
{
    public function key(): string;

    public function label(): string;

    public function description(): string;

    public function supportsWebhooks(): bool;

    public function isConfigured(): bool;

    public function createPayment(PaymentOrderData $order): PaymentCheckoutResult;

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
