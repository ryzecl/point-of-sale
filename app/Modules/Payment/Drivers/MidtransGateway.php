<?php

namespace App\Modules\Payment\Drivers;

use App\Contracts\AppSettingsStore;
use App\DTOs\Payment\NormalizedPaymentWebhook;
use App\DTOs\Payment\PaymentCheckoutResult;
use App\DTOs\Payment\PaymentOrderData;
use App\DTOs\Payment\PaymentOrderItemData;
use App\Enums\NormalizedWebhookStatus;
use App\Enums\PaymentFlow;
use App\Modules\Payment\Contracts\PaymentGatewayContract;
use App\Modules\Payment\Exceptions\PaymentWebhookSignatureException;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Str;
use Midtrans\Config;
use Midtrans\Snap;
use RuntimeException;

class MidtransGateway implements PaymentGatewayContract
{
    public function __construct(
        private readonly AppSettingsStore $settings
    ) {}

    public function key(): string
    {
        return 'midtrans';
    }

    public function label(): string
    {
        return 'Midtrans Snap';
    }

    public function description(): string
    {
        return 'Accept QRIS, e-wallets, virtual accounts, and cards through Midtrans Snap popup.';
    }

    public function supportsWebhooks(): bool
    {
        return true;
    }

    public function isConfigured(): bool
    {
        $config = $this->settings->getMidtransConfig();

        return $config['server_key'] !== '' && $config['client_key'] !== '';
    }

    public function createPayment(PaymentOrderData $order): PaymentCheckoutResult
    {
        $config = $this->settings->getMidtransConfig();

        if ($config['server_key'] === '') {
            throw new RuntimeException('Midtrans server key is not configured.');
        }

        $this->bootSdk($config);

        $itemDetails = array_map(
            static fn (PaymentOrderItemData $item): array => [
                'id' => $item->itemId,
                'price' => $item->price,
                'quantity' => $item->quantity,
                'name' => $item->name,
            ],
            $order->items,
        );

        $discountAmount = (int) round($order->discount);

        if ($discountAmount > 0) {
            $itemDetails[] = [
                'id' => 'DISCOUNT',
                'price' => -$discountAmount,
                'quantity' => 1,
                'name' => Str::limit(
                    $order->couponCode ? 'Discount '.$order->couponCode : 'Discount',
                    50,
                    '',
                ),
            ];
        }

        $taxAmount = (int) round($order->tax);

        if ($taxAmount > 0) {
            $taxSettings = $this->settings->getTaxAndOrderSettings();
            $rateLabel = rtrim(rtrim(number_format($order->taxRate * 100, 2, '.', ''), '0'), '.');

            // Midtrans requires item_details sum to match gross_amount.
            $itemDetails[] = [
                'id' => 'TAX',
                'price' => $taxAmount,
                'quantity' => 1,
                'name' => trim($taxSettings['tax_label'].' '.$rateLabel.'%'),
            ];
        }

        $grossAmount = (int) round($order->grandTotal);
        $detailsSum = array_sum(array_map(
            static fn (array $line): int => $line['price'] * $line['quantity'],
            $itemDetails,
        ));
        $roundingDiff = $grossAmount - $detailsSum;

        if ($roundingDiff !== 0) {
            $itemDetails[] = [
                'id' => 'ROUNDING',
                'price' => $roundingDiff,
                'quantity' => 1,
                'name' => 'Rounding Adjustment',
            ];
        }

        $params = [
            'transaction_details' => [
                'order_id' => $order->orderCode,
                'gross_amount' => $grossAmount,
            ],
            'item_details' => $itemDetails,
            'customer_details' => [
                'first_name' => $order->customerName,
                'email' => $order->customerEmail,
            ],
            'expiry' => [
                'unit' => 'minutes',
                'duration' => 15,
            ],
        ];

        $snapToken = Snap::getSnapToken($params);

        return new PaymentCheckoutResult(
            provider: $this->key(),
            flow: PaymentFlow::SNAP_POPUP,
            snapToken: $snapToken,
        );
    }

    public function parseWebhook(Request $request): NormalizedPaymentWebhook
    {
        $config = $this->settings->getMidtransConfig();
        $payload = $request->all();

        $orderId = (string) ($payload['order_id'] ?? '');
        $transactionStatus = strtolower((string) ($payload['transaction_status'] ?? ''));
        $fraudStatus = isset($payload['fraud_status']) ? strtolower((string) $payload['fraud_status']) : null;
        $transactionId = isset($payload['transaction_id']) ? (string) $payload['transaction_id'] : null;
        $statusCode = (string) ($payload['status_code'] ?? '');
        $grossAmount = (string) ($payload['gross_amount'] ?? '');
        $signatureKey = (string) ($payload['signature_key'] ?? '');

        if ($orderId === '' || $transactionStatus === '') {
            throw new RuntimeException('Invalid Midtrans webhook payload.');
        }

        $signingKey = (string) ($config['signature_key'] ?? '');

        if ($signingKey === '') {
            $signingKey = (string) ($config['server_key'] ?? '');
        }

        if ($statusCode === '' || $grossAmount === '' || $signatureKey === '' || $signingKey === '') {
            Log::warning('Midtrans webhook is missing signature data.', ['order_id' => $orderId]);

            throw new PaymentWebhookSignatureException('Midtrans signature data is required.');
        }

        $expectedSignature = hash('sha512', $orderId.$statusCode.$grossAmount.$signingKey);

        if (! hash_equals($expectedSignature, $signatureKey)) {
            Log::warning('Invalid Midtrans webhook signature.', ['order_id' => $orderId]);

            throw new PaymentWebhookSignatureException('Invalid Midtrans signature key.');
        }

        $normalizedStatus = match ($transactionStatus) {
            'capture' => $fraudStatus === 'accept'
                ? NormalizedWebhookStatus::PAID
                : NormalizedWebhookStatus::IGNORED,
            'settlement' => NormalizedWebhookStatus::PAID,
            'pending' => NormalizedWebhookStatus::PENDING,
            'deny', 'cancel' => NormalizedWebhookStatus::CANCELLED,
            'expire' => NormalizedWebhookStatus::EXPIRED,
            default => NormalizedWebhookStatus::IGNORED,
        };

        return new NormalizedPaymentWebhook(
            provider: $this->key(),
            orderCode: $orderId,
            status: $normalizedStatus,
            externalReference: $transactionId,
            rawStatus: $transactionStatus,
            isTestNotification: str_starts_with($orderId, 'payment_notif_test_'),
        );
    }

    /**
     * @return array<string, mixed>
     */
    public function getClientConfig(): array
    {
        $config = $this->settings->getMidtransConfig();

        return [
            'provider' => $this->key(),
            'label' => $this->label(),
            'flow' => PaymentFlow::SNAP_POPUP->value,
            'configured' => $this->isConfigured(),
            'clientKey' => $config['client_key'],
            'snapUrl' => $config['snap_url'],
            'isProduction' => $config['is_production'],
        ];
    }

    /**
     * @return array{ok: bool, message: string}
     */
    public function testConnection(): array
    {
        $config = $this->settings->getMidtransConfig();

        if ($config['server_key'] === '' || $config['client_key'] === '') {
            return [
                'ok' => false,
                'message' => 'Both Midtrans server key and client key are required before testing.',
            ];
        }

        $baseUrl = $config['is_production']
            ? 'https://api.midtrans.com'
            : 'https://api.sandbox.midtrans.com';

        try {
            $response = Http::withBasicAuth($config['server_key'], '')
                ->acceptJson()
                ->timeout(8)
                ->get("{$baseUrl}/v2/POS-HEALTHCHECK-PING/status");

            if ($response->status() === 401) {
                return [
                    'ok' => false,
                    'message' => 'Midtrans rejected the server key (401 Unauthorized). Check the key and mode (Sandbox vs Production).',
                ];
            }

            if (in_array($response->status(), [200, 404], true)) {
                $envLabel = $config['is_production'] ? 'Production' : 'Sandbox';

                return [
                    'ok' => true,
                    'message' => "Connection to Midtrans ({$envLabel}) verified successfully.",
                ];
            }

            return [
                'ok' => false,
                'message' => "Midtrans returned unexpected HTTP status {$response->status()}.",
            ];
        } catch (\Throwable $e) {
            return [
                'ok' => false,
                'message' => 'Could not reach Midtrans API: '.$e->getMessage(),
            ];
        }
    }

    /**
     * @param  array{is_production: bool, server_key: string}  $config
     */
    private function bootSdk(array $config): void
    {
        Config::$serverKey = $config['server_key'];
        Config::$isProduction = $config['is_production'];
        Config::$isSanitized = true;
        Config::$is3ds = true;
    }
}
