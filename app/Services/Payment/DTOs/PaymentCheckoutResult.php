<?php

namespace App\Services\Payment\DTOs;

use App\Services\Payment\Enums\PaymentFlow;

readonly class PaymentCheckoutResult
{
    public function __construct(
        public string $provider,
        public PaymentFlow $flow,
        public ?string $snapToken = null,
        public ?string $checkoutUrl = null,
        public ?string $qrImageUrl = null,
        public ?string $instructions = null,
        public ?string $externalReference = null,
    ) {}

    /**
     * @return array<string, string|null>
     */
    public function toArray(): array
    {
        return [
            'provider' => $this->provider,
            'flow' => $this->flow->value,
            'snapToken' => $this->snapToken,
            'checkoutUrl' => $this->checkoutUrl,
            'qrImageUrl' => $this->qrImageUrl,
            'instructions' => $this->instructions,
            'externalReference' => $this->externalReference,
        ];
    }
}
