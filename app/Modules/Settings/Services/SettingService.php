<?php

namespace App\Modules\Settings\Services;

use App\Contracts\AppSettingsStore;
use App\Modules\Settings\Models\AppSetting;
use Illuminate\Contracts\Encryption\DecryptException;
use Illuminate\Database\QueryException;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Crypt;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Schema;
use Illuminate\Support\Facades\Storage;

class SettingService implements AppSettingsStore
{
    public const CACHE_KEY = 'app_settings.all';

    public const SMTP_PROFILE_KEY = 'email.smtp_profile';

    public const DEFAULT_SNAP_SANDBOX_URL = 'https://app.sandbox.midtrans.com/snap/snap.js';

    public const DEFAULT_SNAP_PRODUCTION_URL = 'https://app.midtrans.com/snap/snap.js';

    /**
     * Keys automatically encrypted at rest and never exposed in plain text to the frontend.
     *
     * @var array<int, string>
     */
    public const ENCRYPTED_KEYS = [
        'payment.midtrans.server_key',
        'payment.midtrans.signature_key',
        'payment.xendit.secret_key',
        'payment.xendit.webhook_token',
        'payment.stripe.secret_key',
        'payment.stripe.webhook_secret',
        self::SMTP_PROFILE_KEY,
    ];

    /**
     * @return array<string, mixed>
     */
    public function loadAll(): array
    {
        try {
            if (! Schema::hasTable('app_settings')) {
                return [];
            }

            return Cache::rememberForever(self::CACHE_KEY, function (): array {
                $settings = [];

                foreach (AppSetting::where('key', '!=', self::SMTP_PROFILE_KEY)->get() as $row) {
                    $value = $row->value;

                    if ($row->is_encrypted && $value !== null && $value !== '') {
                        try {
                            $value = Crypt::decryptString($value);
                        } catch (DecryptException) {
                            Log::warning('Failed to decrypt app setting.', ['key' => $row->key]);
                            $value = null;
                        }
                    }

                    $settings[$row->key] = $value;
                }

                return $settings;
            });
        } catch (QueryException) {
            return [];
        }
    }

    public function get(string $key, mixed $default = null): mixed
    {
        $all = $this->loadAll();

        if (! array_key_exists($key, $all) || $all[$key] === null || $all[$key] === '') {
            return $default;
        }

        return $all[$key];
    }

    public function getBool(string $key, bool $default = false): bool
    {
        $value = $this->get($key);

        if ($value === null) {
            return $default;
        }

        return filter_var($value, FILTER_VALIDATE_BOOLEAN);
    }

    /** @return array<string, mixed> */
    public function getSmtpProfile(): array
    {
        if (! Schema::hasTable('app_settings')) {
            return [];
        }

        $ciphertext = AppSetting::where('key', self::SMTP_PROFILE_KEY)
            ->where('is_encrypted', true)
            ->value('value');

        if ($ciphertext === null) {
            return [];
        }

        try {
            $profile = json_decode(Crypt::decryptString($ciphertext), true);

            return is_array($profile) ? $profile : [];
        } catch (DecryptException) {
            Log::warning('Could not decrypt the saved SMTP profile.');

            return [];
        }
    }

    public function set(string $group, string $key, mixed $value, bool $encrypt = false): void
    {
        $shouldEncrypt = $encrypt || in_array($key, self::ENCRYPTED_KEYS, true);

        if ($value === null || $value === '') {
            AppSetting::where('key', $key)->delete();
            $this->forgetCache();

            return;
        }

        $storedValue = is_bool($value)
            ? ($value ? '1' : '0')
            : (string) $value;

        if ($shouldEncrypt) {
            $storedValue = Crypt::encryptString($storedValue);
        }

        AppSetting::updateOrCreate(
            ['key' => $key],
            [
                'group' => $group,
                'value' => $storedValue,
                'is_encrypted' => $shouldEncrypt,
            ],
        );

        $this->forgetCache();
    }

    /**
     * @param  array<string, mixed>  $values
     * @param  array<int, string>  $clearKeys
     */
    public function setMany(string $group, array $values, array $clearKeys = []): void
    {
        foreach ($clearKeys as $clearKey) {
            AppSetting::where('key', $clearKey)->delete();
        }

        foreach ($values as $key => $value) {
            if (in_array($key, $clearKeys, true)) {
                continue;
            }

            $isSecret = in_array($key, self::ENCRYPTED_KEYS, true);

            if ($isSecret && ($value === null || $value === '')) {
                continue;
            }

            $storedValue = is_bool($value)
                ? ($value ? '1' : '0')
                : ($value === null ? null : (string) $value);

            if ($storedValue === null || $storedValue === '') {
                AppSetting::where('key', $key)->delete();

                continue;
            }

            if ($isSecret) {
                $storedValue = Crypt::encryptString($storedValue);
            }

            AppSetting::updateOrCreate(
                ['key' => $key],
                [
                    'group' => $group,
                    'value' => $storedValue,
                    'is_encrypted' => $isSecret,
                ],
            );
        }

        $this->forgetCache();
    }

    public function forgetCache(): void
    {
        Cache::forget(self::CACHE_KEY);
    }

    public function maskSecret(?string $value): ?string
    {
        if ($value === null || $value === '') {
            return null;
        }

        if (strlen($value) <= 4) {
            return '••••';
        }

        return '••••••••'.substr($value, -4);
    }

    /**
     * @return array{name: string, address: string, phone: string, receipt_footer: string, show_cashier_on_receipt: bool, show_table_on_receipt: bool}
     */
    public function getStoreSettings(): array
    {
        return [
            'name' => (string) $this->get('store.name', config('app.name', 'Point of Sale')),
            'address' => (string) $this->get('store.address', ''),
            'phone' => (string) $this->get('store.phone', ''),
            'receipt_footer' => (string) $this->get('store.receipt_footer', 'Thank you for your visit!'),
            'show_cashier_on_receipt' => $this->getBool('store.show_cashier_on_receipt', true),
            'show_table_on_receipt' => $this->getBool('store.show_table_on_receipt', true),
        ];
    }

    /**
     * @return array{tax_enabled: bool, tax_rate: float, tax_rate_decimal: float, tax_label: string, order_prefix: string, require_table_number: bool, default_min_stock: int}
     */
    public function getTaxAndOrderSettings(): array
    {
        $taxEnabled = $this->getBool('tax.enabled', true);
        $taxRate = (float) $this->get('tax.rate', 10);

        if ($taxRate < 0) {
            $taxRate = 0.0;
        }

        return [
            'tax_enabled' => $taxEnabled,
            'tax_rate' => $taxRate,
            'tax_rate_decimal' => $taxEnabled ? round($taxRate / 100, 4) : 0.0,
            'tax_label' => (string) $this->get('tax.label', 'PPN'),
            'order_prefix' => strtoupper((string) $this->get('order.prefix', 'TRX')),
            'require_table_number' => $this->getBool('order.require_table_number', true),
            'default_min_stock' => max(0, (int) $this->get('inventory.default_min_stock', 5)),
        ];
    }

    /**
     * @return array{is_production: bool, client_key: string, server_key: string, signature_key: string, snap_url: string, server_key_source: string, signature_key_source: string}
     */
    public function getMidtransConfig(): array
    {
        $dbIsProd = $this->get('payment.midtrans.is_production');
        $isProduction = $dbIsProd !== null
            ? filter_var($dbIsProd, FILTER_VALIDATE_BOOLEAN)
            : (bool) config('midtrans.is_production', false);

        $clientKey = (string) $this->get('payment.midtrans.client_key', config('midtrans.client_key', ''));

        $dbServerKey = $this->get('payment.midtrans.server_key');
        $envServerKey = (string) config('midtrans.server_key', '');

        if ($dbServerKey !== null && $dbServerKey !== '') {
            $serverKey = (string) $dbServerKey;
            $serverKeySource = 'database';
        } elseif ($envServerKey !== '') {
            $serverKey = $envServerKey;
            $serverKeySource = 'env';
        } else {
            $serverKey = '';
            $serverKeySource = 'none';
        }

        $dbSignatureKey = $this->get('payment.midtrans.signature_key');
        $envSignatureKey = (string) config('midtrans.signature_key', '');

        if ($dbSignatureKey !== null && $dbSignatureKey !== '') {
            $signatureKey = (string) $dbSignatureKey;
            $signatureKeySource = 'database';
        } elseif ($envSignatureKey !== '') {
            $signatureKey = $envSignatureKey;
            $signatureKeySource = 'env';
        } elseif ($serverKey !== '') {
            $signatureKey = $serverKey;
            $signatureKeySource = 'server_key';
        } else {
            $signatureKey = '';
            $signatureKeySource = 'none';
        }

        $defaultSnapUrl = $isProduction
            ? self::DEFAULT_SNAP_PRODUCTION_URL
            : (string) config('midtrans.snap_url', self::DEFAULT_SNAP_SANDBOX_URL);

        $snapUrl = (string) $this->get('payment.midtrans.snap_url', $defaultSnapUrl);

        return [
            'is_production' => $isProduction,
            'client_key' => $clientKey,
            'server_key' => $serverKey,
            'signature_key' => $signatureKey,
            'snap_url' => $snapUrl,
            'server_key_source' => $serverKeySource,
            'signature_key_source' => $signatureKeySource,
        ];
    }

    /**
     * @return array{label: string, instructions: string, image_path: string, image_url: string}
     */
    public function getManualQrisConfig(): array
    {
        $imagePath = (string) $this->get('payment.manual_qris.image_path', '');
        $imageUrl = $imagePath !== '' ? Storage::disk('public')->url($imagePath) : '';

        return [
            'label' => (string) $this->get('payment.manual_qris.label', 'QRIS Toko'),
            'instructions' => (string) $this->get(
                'payment.manual_qris.instructions',
                'Scan QRIS di meja kasir, lalu konfirmasi pembayaran pada halaman Orders.',
            ),
            'image_path' => $imagePath,
            'image_url' => $imageUrl,
        ];
    }

    /**
     * @return array{cash_enabled: bool, non_cash_enabled: bool, active_provider: string}
     */
    public function getPaymentSettingsPublic(): array
    {
        return [
            'cash_enabled' => $this->getBool('payment.cash_enabled', true),
            'non_cash_enabled' => $this->getBool('payment.non_cash_enabled', true),
            'active_provider' => (string) $this->get('payment.active_provider', 'midtrans'),
        ];
    }

    /**
     * Safe non-secret configuration shared across Inertia requests.
     *
     * @return array{store: array<string, mixed>, tax: array<string, mixed>, payment: array<string, mixed>}
     */
    public function getPublicSettings(): array
    {
        return [
            'store' => $this->getStoreSettings(),
            'tax' => $this->getTaxAndOrderSettings(),
            'payment' => $this->getPaymentSettingsPublic(),
        ];
    }

    /**
     * Admin-only payment settings payload. Never returns raw secret keys.
     *
     * @return array<string, mixed>
     */
    public function getPaymentSettingsForAdmin(): array
    {
        $public = $this->getPaymentSettingsPublic();
        $midtrans = $this->getMidtransConfig();
        $manualQris = $this->getManualQrisConfig();

        return [
            'cash_enabled' => $public['cash_enabled'],
            'non_cash_enabled' => $public['non_cash_enabled'],
            'active_provider' => $public['active_provider'],
            'midtrans' => [
                'is_production' => $midtrans['is_production'],
                'client_key' => $midtrans['client_key'],
                'snap_url' => $midtrans['snap_url'],
                'has_server_key' => $midtrans['server_key'] !== '',
                'server_key_masked' => $this->maskSecret($midtrans['server_key']),
                'server_key_source' => $midtrans['server_key_source'],
                'has_signature_key' => in_array($midtrans['signature_key_source'], ['database', 'env'], true),
                'signature_key_masked' => in_array($midtrans['signature_key_source'], ['database', 'env'], true)
                    ? $this->maskSecret($midtrans['signature_key'])
                    : null,
                'signature_key_source' => $midtrans['signature_key_source'],
                'webhook_url' => url('/api/webhooks/payment/midtrans'),
                'legacy_webhook_url' => url('/api/webhook/midtrans'),
            ],
            'manual_qris' => [
                'label' => $manualQris['label'],
                'instructions' => $manualQris['instructions'],
                'image_url' => $manualQris['image_url'],
                'has_image' => $manualQris['image_path'] !== '',
            ],
        ];
    }
}
