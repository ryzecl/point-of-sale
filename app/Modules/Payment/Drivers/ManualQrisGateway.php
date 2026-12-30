<?php

namespace App\Modules\Payment\Drivers;

use App\Contracts\AppSettingsStore;
use App\DTOs\Payment\NormalizedPaymentWebhook;
use App\DTOs\Payment\PaymentCheckoutResult;
use App\DTOs\Payment\PaymentOrderData;
use App\Enums\PaymentFlow;
use App\Modules\Payment\Contracts\PaymentGatewayContract;
use Illuminate\Http\Request;
use RuntimeException;

class ManualQrisGateway implements PaymentGatewayContract
{
    public function __construct(
        private readonly AppSettingsStore $settings
    ) {}

    public function key(): string
    {
        return 'manual_qris';
    }

    public function label(): string
    {
        return 'Manual QRIS';
    }

    public function description(): string
    {
        return 'Display your static store QRIS image with manual payment confirmation on the Orders page.';
    }

    public function supportsWebhooks(): bool
    {
        return false;
    }

    public function isConfigured(): bool
    {
        return true;
    }

    public function createPayment(PaymentOrderData $order): PaymentCheckoutResult
    {
        $config = $this->settings->getManualQrisConfig();

        return new PaymentCheckoutResult(
            provider: $this->key(),
            flow: PaymentFlow::QR_DISPLAY,
            qrImageUrl: $config['image_url'] !== '' ? $config['image_url'] : null,
            instructions: $config['instructions'],
        );
    }

    public function parseWebhook(Request $request): NormalizedPaymentWebhook
    {
        throw new RuntimeException('Manual QRIS does not support external webhooks.');
    }

    /**
     * @return array<string, mixed>
     */
    public function getClientConfig(): array
    {
        $config = $this->settings->getManualQrisConfig();

        return [
            'provider' => $this->key(),
            'label' => $config['label'],
            'flow' => PaymentFlow::QR_DISPLAY->value,
            'configured' => true,
            'qrImageUrl' => $config['image_url'] !== '' ? $config['image_url'] : null,
            'instructions' => $config['instructions'],
        ];
    }

    /**
     * @return array{ok: bool, message: string}
     */
    public function testConnection(): array
    {
        $config = $this->settings->getManualQrisConfig();

        if ($config['image_path'] === '') {
            return [
                'ok' => true,
                'message' => 'Manual QRIS is active. Upload a QRIS image so cashiers can show it during checkout.',
            ];
        }

        return [
            'ok' => true,
            'message' => 'Manual QRIS is active and ready for counter payments.',
        ];
    }
}
