<?php

namespace App\Contracts;

use App\DTOs\Payment\PaymentCheckoutResult;
use App\DTOs\Payment\PaymentOrderData;

interface PaymentGateway
{
    public function hasDriver(string $provider): bool;

    public function getDefaultDriver(): string;

    public function createPayment(PaymentOrderData $order, ?string $provider = null): PaymentCheckoutResult;

    /**
     * @return array<string, mixed>
     */
    public function getClientConfig(?string $provider = null): array;

    /**
     * @return array<int, array{key: string, label: string, description: string, supports_webhooks: bool, configured: bool}>
     */
    public function availableDrivers(): array;

    /**
     * @return array{provider: string, label: string, ok: bool, message: string}
     */
    public function testConnection(?string $provider = null): array;
}
