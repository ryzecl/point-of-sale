<?php

namespace App\Modules\OnlineOrdering\Services;

use App\Contracts\AppSettingsStore;

class StorePinService
{
    private const PIN_KEY = 'module.online_ordering.daily_pin';

    private const DATE_KEY = 'module.online_ordering.daily_pin_date';

    public function __construct(
        private readonly AppSettingsStore $settings,
    ) {}

    public function getTodayPin(): string
    {
        $today = now()->toDateString();
        $savedDate = (string) $this->settings->get(self::DATE_KEY, '');
        $savedPin = (string) $this->settings->get(self::PIN_KEY, '');

        if ($savedDate === $today && preg_match('/^\d{4}$/', $savedPin) === 1) {
            return $savedPin;
        }

        return $this->rotate();
    }

    public function rotate(): string
    {
        $pin = str_pad((string) random_int(0, 9999), 4, '0', STR_PAD_LEFT);

        $this->settings->setMany('modules', [
            self::PIN_KEY => $pin,
            self::DATE_KEY => now()->toDateString(),
        ]);

        return $pin;
    }

    public function verify(?string $input): bool
    {
        $normalized = trim((string) $input);

        if (preg_match('/^\d{4}$/', $normalized) !== 1) {
            return false;
        }

        return hash_equals($this->getTodayPin(), $normalized);
    }
}
