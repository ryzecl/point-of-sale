<?php

namespace App\Modules\OnlineOrdering\Jobs;

use App\Contracts\AppSettingsStore;
use App\Contracts\TransactionalMailer;
use App\Modules\OnlineOrdering\Mail\VerificationCode;
use App\Modules\OnlineOrdering\Services\GuestEmailSettings;
use App\Modules\OnlineOrdering\Services\GuestVerification;
use Illuminate\Contracts\Queue\ShouldBeEncrypted;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Foundation\Queue\Queueable;
use Illuminate\Support\Facades\Cache;

class SendGuestCode implements ShouldBeEncrypted, ShouldQueue
{
    use Queueable;

    public int $tries = 3;

    public int $backoff = 10;

    public function __construct(
        private readonly string $id,
        private readonly string $email,
        private readonly string $code,
        private readonly string $purpose,
        private readonly int $expiresAt,
    ) {}

    public function handle(TransactionalMailer $mail, GuestEmailSettings $settings, AppSettingsStore $store): void
    {
        if (! $settings->notificationsEnabled()
            || ($this->purpose === 'history' && ! $settings->historyEnabled())
            || now()->timestamp >= $this->expiresAt
            || ! Cache::has(GuestVerification::cacheKey($this->id))) {
            return;
        }

        $mail->send($this->email, new VerificationCode(
            $this->code,
            $this->purpose,
            $this->expiresAt,
            $store->getStoreSettings()['name'],
        ));
    }
}
