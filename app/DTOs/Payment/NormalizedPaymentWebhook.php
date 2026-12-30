<?php

namespace App\DTOs\Payment;

use App\Enums\NormalizedWebhookStatus;

readonly class NormalizedPaymentWebhook
{
    public function __construct(
        public string $provider,
        public string $orderCode,
        public NormalizedWebhookStatus $status,
        public ?string $externalReference = null,
        public ?string $rawStatus = null,
        public bool $isTestNotification = false,
    ) {}
}
