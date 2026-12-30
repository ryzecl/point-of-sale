<?php

namespace App\Modules\OnlineOrdering\Services;

use App\Contracts\TransactionalMailer;
use App\Modules\OnlineOrdering\Jobs\SendGuestCode;
use App\Modules\OnlineOrdering\Models\GuestPurchase;
use Illuminate\Contracts\Session\Session;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Crypt;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\RateLimiter;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;
use Inertia\Inertia;
use Throwable;

class GuestVerification
{
    private const CHALLENGE = 'online_ordering.challenge';

    private const VERIFIED = 'online_ordering.verified_email';

    public function __construct(
        private readonly GuestEmailSettings $settings,
        private readonly TransactionalMailer $mail,
    ) {}

    public function verifiedEmail(Session $session): ?string
    {
        $ciphertext = $session->get(self::VERIFIED);

        return $ciphertext ? Crypt::decryptString($ciphertext) : null;
    }

    /** @return array<string, mixed> */
    public function props(Session $session, string $purpose, bool $table = false): array
    {
        $challenge = $session->get(self::CHALLENGE);
        $enabled = $purpose === 'history' ? $this->settings->historyEnabled() : $this->settings->notificationsEnabled();

        if (! $enabled || ($challenge['purpose'] ?? null) !== $purpose) {
            $challenge = null;
        }

        return [
            'enabled' => $enabled,
            'available' => $enabled && $this->mail->ready(),
            'historyEnabled' => $this->settings->historyEnabled(),
            'emailRequired' => $purpose === 'checkout' && $this->settings->requiresEmail($table),
            'otpRequired' => $purpose === 'checkout' && $this->settings->requiresOtp($table),
            'verifiedEmail' => $this->verifiedEmail($session),
            'pendingEmail' => $challenge ? Crypt::decryptString($challenge['email']) : null,
            'expiresAt' => $challenge['expiresAt'] ?? null,
            'resendAt' => $challenge['resendAt'] ?? null,
        ];
    }

    public function send(Session $session, string $email, string $purpose): void
    {
        if (! $this->mail->ready()) {
            throw ValidationException::withMessages(['email' => 'Email delivery is unavailable. Please contact staff.']);
        }

        $email = GuestPurchase::normalize($email);
        $key = 'guest-email:'.GuestPurchase::lookupKey($email);
        $cooldown = $this->settings->resendSeconds();

        if (RateLimiter::tooManyAttempts($key, 10) || ! Cache::add($key.':cooldown', true, $cooldown)) {
            throw ValidationException::withMessages(['email' => 'Please wait before requesting another code.']);
        }

        RateLimiter::hit($key, 3600);
        $this->discardChallenge($session);
        $id = (string) Str::uuid();
        $code = sprintf('%06d', random_int(0, 999999));
        $expires = now()->addMinutes($this->settings->expiryMinutes());
        $session->put(self::CHALLENGE, [
            'id' => $id,
            'email' => Crypt::encryptString($email),
            'purpose' => $purpose,
            'expiresAt' => $expires->timestamp,
            'resendAt' => now()->addSeconds($cooldown)->timestamp,
            'attempts' => $this->settings->maxAttempts(),
        ]);

        try {
            Cache::put(self::cacheKey($id), Hash::make($code), $expires);
            SendGuestCode::dispatch($id, $email, $code, $purpose, $expires->timestamp);
        } catch (Throwable) {
            $this->discardChallenge($session);
            Cache::forget($key.':cooldown');
            throw ValidationException::withMessages(['email' => 'Could not send the code. Try again later.']);
        }
    }

    public function verify(Session $session, string $email, string $purpose, string $code): void
    {
        $challenge = $session->get(self::CHALLENGE);
        $email = GuestPurchase::normalize($email);
        $digest = $challenge ? Cache::get(self::cacheKey($challenge['id'])) : null;

        if (! $digest || $challenge['expiresAt'] <= now()->timestamp) {
            $this->discardChallenge($session);
            throw ValidationException::withMessages(['code' => 'This code is no longer valid. Request a new code.']);
        }

        if ($purpose !== $challenge['purpose'] || $email !== Crypt::decryptString($challenge['email']) || ! Hash::check($code, $digest)) {
            if (--$challenge['attempts'] <= 0) {
                $this->discardChallenge($session);
                throw ValidationException::withMessages(['code' => 'Too many attempts. Request a new code.']);
            }

            $session->put(self::CHALLENGE, $challenge);
            throw ValidationException::withMessages(['code' => 'The verification code does not match.']);
        }

        $previousEmail = $this->verifiedEmail($session);
        $this->discardChallenge($session);

        if ($previousEmail !== null && $previousEmail !== $email) {
            $session->forget([self::VERIFIED, GuestOrderHistory::SESSION_KEY]);
        }

        $session->regenerate(true);
        $session->put(self::VERIFIED, Crypt::encryptString($email));
        Inertia::clearHistory();
    }

    public function forget(Session $session): void
    {
        $this->discardChallenge($session);
        $session->forget([self::VERIFIED, GuestOrderHistory::SESSION_KEY]);

        $session->regenerate(true);
        Inertia::clearHistory();
    }

    public static function cacheKey(string $id): string
    {
        return 'guest-code:'.$id;
    }

    private function discardChallenge(Session $session): void
    {
        $challenge = $session->pull(self::CHALLENGE);

        if ($challenge) {
            Cache::forget(self::cacheKey($challenge['id']));
        }
    }
}
