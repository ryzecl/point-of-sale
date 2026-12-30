<?php

namespace App\Services\Payment;

use App\Services\Payment\Contracts\PaymentGatewayContract;
use App\Services\Payment\Drivers\ManualQrisGateway;
use App\Services\Payment\Drivers\MidtransGateway;
use App\Services\SettingService;
use Closure;
use Illuminate\Contracts\Container\Container;
use InvalidArgumentException;

class PaymentGatewayManager
{
    /**
     * @var array<string, Closure(Container): PaymentGatewayContract>
     */
    private array $customCreators = [];

    /**
     * @var array<string, class-string<PaymentGatewayContract>>
     */
    private array $builtInDrivers = [
        'midtrans' => MidtransGateway::class,
        'manual_qris' => ManualQrisGateway::class,
    ];

    public function __construct(
        private readonly Container $container,
        private readonly SettingService $settings,
    ) {}

    public function extend(string $key, Closure $creator): self
    {
        $this->customCreators[$key] = $creator;

        return $this;
    }

    public function hasDriver(string $provider): bool
    {
        return array_key_exists($provider, $this->customCreators)
            || array_key_exists($provider, $this->builtInDrivers);
    }

    public function getDefaultDriver(): string
    {
        $configured = (string) $this->settings->get('payment.active_provider', 'midtrans');

        return $this->hasDriver($configured) ? $configured : 'midtrans';
    }

    public function driver(?string $provider = null): PaymentGatewayContract
    {
        $key = $provider ?: $this->getDefaultDriver();

        if (isset($this->customCreators[$key])) {
            return ($this->customCreators[$key])($this->container);
        }

        if (isset($this->builtInDrivers[$key])) {
            return $this->container->make($this->builtInDrivers[$key]);
        }

        throw new InvalidArgumentException("Unsupported payment gateway driver [{$key}].");
    }

    /**
     * @return array<int, array{key: string, label: string, description: string, supports_webhooks: bool, configured: bool}>
     */
    public function availableDrivers(): array
    {
        $keys = array_unique([
            ...array_keys($this->builtInDrivers),
            ...array_keys($this->customCreators),
        ]);

        $drivers = [];

        foreach ($keys as $key) {
            $gateway = $this->driver($key);

            $drivers[] = [
                'key' => $gateway->key(),
                'label' => $gateway->label(),
                'description' => $gateway->description(),
                'supports_webhooks' => $gateway->supportsWebhooks(),
                'configured' => $gateway->isConfigured(),
            ];
        }

        return $drivers;
    }
}
