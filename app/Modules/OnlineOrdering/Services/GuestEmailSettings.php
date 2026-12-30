<?php

namespace App\Modules\OnlineOrdering\Services;

use App\Contracts\AppSettingsStore;
use App\Support\Modules\ModuleRegistry;

class GuestEmailSettings
{
    public function __construct(
        private readonly ModuleRegistry $modules,
        private readonly AppSettingsStore $settings,
    ) {}

    public function notificationsEnabled(): bool
    {
        return $this->modules->isEnabled('online_ordering') && $this->option('email_enabled', false);
    }

    public function receiptsEnabled(): bool
    {
        return $this->notificationsEnabled() && $this->option('send_digital_receipt');
    }

    public function statusUpdatesEnabled(): bool
    {
        return $this->notificationsEnabled() && $this->option('send_order_updates', false);
    }

    public function historyEnabled(): bool
    {
        return $this->notificationsEnabled() && $this->option('email_order_history');
    }

    public function requiresOtp(bool $table): bool
    {
        return $this->notificationsEnabled() && ($table
            ? $this->option('require_table_email_otp', false)
            : $this->option('require_email_otp'));
    }

    public function requiresEmail(bool $table): bool
    {
        return $this->notificationsEnabled() && ($this->requiresOtp($table) || $this->option('require_customer_email'));
    }

    public function expiryMinutes(): int
    {
        return max(1, min(15, (int) $this->settings->get('module.online_ordering.otp_expiry_minutes', 5)));
    }

    public function resendSeconds(): int
    {
        return max(30, min(300, (int) $this->settings->get('module.online_ordering.otp_resend_seconds', 60)));
    }

    public function maxAttempts(): int
    {
        return max(1, min(10, (int) $this->settings->get('module.online_ordering.otp_max_attempts', 5)));
    }

    private function option(string $key, bool $default = true): bool
    {
        return $this->modules->getOptionBool('online_ordering', $key, $default);
    }
}
