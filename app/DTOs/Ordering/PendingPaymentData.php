<?php

namespace App\DTOs\Ordering;

readonly class PendingPaymentData
{
    public function __construct(
        public string $provider,
        public string $flow,
        public ?string $snapToken = null,
        public ?string $checkoutUrl = null,
        public ?string $qrImageUrl = null,
        public ?string $instructions = null,
    ) {}

    /**
     * @return array<string, string|null>
     */
    public function toArray(): array
    {
        return [
            'provider' => $this->provider,
            'flow' => $this->flow,
            'snapToken' => $this->snapToken,
            'checkoutUrl' => $this->checkoutUrl,
            'qrImageUrl' => $this->qrImageUrl,
            'instructions' => $this->instructions,
        ];
    }
}
