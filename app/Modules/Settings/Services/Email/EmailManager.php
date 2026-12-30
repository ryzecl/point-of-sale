<?php

namespace App\Modules\Settings\Services\Email;

use App\Contracts\TransactionalMailer;
use App\Modules\Settings\Services\SettingService;
use Illuminate\Mail\Mailable;
use Illuminate\Mail\Mailer;
use Illuminate\Mail\MailManager;
use RuntimeException;
use Symfony\Component\Mailer\Exception\TransportExceptionInterface;
use Symfony\Component\Mailer\Transport\Smtp\SmtpTransport;

class EmailManager implements TransactionalMailer
{
    public function __construct(
        private readonly SettingService $settings,
        private readonly MailManager $mail,
    ) {}

    public function ready(): bool
    {
        return $this->configuration() !== null;
    }

    public function send(string $email, Mailable $message): void
    {
        try {
            $this->mailer()->to($email)->sendNow($message);
        } catch (TransportExceptionInterface) {
            throw new RuntimeException('The SMTP server did not accept the message.');
        }
    }

    public function testConnection(): void
    {
        $transport = $this->mailer()->getSymfonyTransport();

        if (! $transport instanceof SmtpTransport) {
            throw new RuntimeException('SMTP transport is unavailable.');
        }

        try {
            $transport->start();
        } catch (TransportExceptionInterface) {
            throw new RuntimeException('Could not connect or authenticate to the SMTP server.');
        } finally {
            $transport->stop();
        }
    }

    private function mailer(): Mailer
    {
        $config = $this->configuration();

        if ($config === null) {
            throw new RuntimeException('SMTP email delivery is not configured.');
        }

        $mailer = $this->mail->build([
            'name' => 'storefront-smtp',
            'transport' => 'smtp',
            'scheme' => $config['scheme'],
            'host' => $config['host'],
            'port' => $config['port'],
            'username' => $config['username'],
            'password' => $config['password'],
            'timeout' => 8,
            'local_domain' => parse_url((string) config('app.url'), PHP_URL_HOST) ?: 'localhost',
            'require_tls' => true,
            'verify_peer' => true,
        ]);
        $mailer->alwaysFrom($config['from_address'], $config['from_name']);

        return $mailer;
    }

    /** @return array<string, mixed>|null */
    private function configuration(): ?array
    {
        $profile = $this->settings->getSmtpProfile();
        $config = ($profile['source'] ?? 'env') === 'database' ? $profile : $this->environmentSmtp();

        if (
            empty($config['host'])
            || ! in_array($config['scheme'] ?? null, ['smtp', 'smtps'], true)
            || ! filter_var($config['port'] ?? null, FILTER_VALIDATE_INT, ['options' => ['min_range' => 1, 'max_range' => 65535]])
            || ($config['username'] ?? '') === ''
            || ($config['password'] ?? '') === ''
            || ! filter_var($config['from_address'] ?? null, FILTER_VALIDATE_EMAIL)
        ) {
            return null;
        }

        return $config;
    }

    /** @return array<string, mixed> */
    private function environmentSmtp(): array
    {
        if (config('mail.default') !== 'smtp') {
            return [];
        }

        $env = config('mail.mailers.smtp', []);
        $url = ($env['url'] ?? '') !== '' && ($env['url'] ?? null) !== null
            ? parse_url($env['url'])
            : [];

        if ($url === false) {
            return [];
        }

        $port = $url['port'] ?? $env['port'] ?? 587;

        return [
            'scheme' => $url['scheme'] ?? $env['scheme'] ?? ((int) $port === 465 ? 'smtps' : 'smtp'),
            'host' => $url['host'] ?? $env['host'] ?? '',
            'port' => $port,
            'username' => isset($url['user']) ? rawurldecode($url['user']) : (string) ($env['username'] ?? ''),
            'password' => isset($url['pass']) ? rawurldecode($url['pass']) : (string) ($env['password'] ?? ''),
            'from_address' => (string) config('mail.from.address'),
            'from_name' => (string) config('mail.from.name'),
        ];
    }
}
