<?php

namespace App\Modules\OnlineOrdering\Services;

use App\Contracts\AppSettingsStore;
use App\Support\Modules\ModuleRegistry;

class PublicOrderingSettings
{
    public function __construct(
        private readonly AppSettingsStore $settings,
        private readonly ModuleRegistry $modules,
    ) {}

    public function allowsOpenCheckout(): bool
    {
        return $this->modules->getOptionBool('online_ordering', 'allow_open_storefront_checkout', true);
    }

    public function requiresStorePin(): bool
    {
        return $this->modules->getOptionBool('online_ordering', 'require_table_pin', false);
    }

    public function requiresOnlinePayment(): bool
    {
        return $this->modules->getOptionBool('online_ordering', 'require_online_payment', false);
    }

    /** @return array{cash_enabled: bool, non_cash_enabled: bool, active_provider: string} */
    public function paymentAvailability(): array
    {
        return $this->settings->getPaymentSettingsPublic();
    }

    /** @return list<string> */
    public function allowedPaymentMethods(bool $storefront): array
    {
        $availability = $this->paymentAvailability();

        if ($storefront && $this->requiresOnlinePayment()) {
            return $availability['non_cash_enabled'] ? ['transfer'] : [];
        }

        $methods = [];

        if ($availability['cash_enabled']) {
            $methods[] = 'cash';
        }

        if ($availability['non_cash_enabled']) {
            $methods[] = 'transfer';
        }

        return $methods;
    }
}
