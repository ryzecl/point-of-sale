<?php

namespace App\Modules\Settings\Http\Controllers;

use App\Http\Controllers\Controller;
use App\Modules\Settings\Services\Email\EmailManager;
use App\Modules\Settings\Services\Email\SettingsTestMail;
use App\Modules\Settings\Services\SettingService;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Validator;
use Illuminate\Validation\Rule;
use Throwable;

class EmailSettingsController extends Controller
{
    public function __construct(
        private readonly SettingService $settings,
        private readonly EmailManager $email,
    ) {}

    public function update(Request $request): RedirectResponse
    {
        $validator = Validator::make($request->all(), [
            'source' => ['required', Rule::in(['env', 'database'])],
            'host' => ['required_if:source,database', 'nullable', 'string', 'max:253', 'regex:/\A[a-z0-9]([a-z0-9.-]*[a-z0-9])?\z/i'],
            'port' => ['required_if:source,database', 'nullable', 'integer', 'between:1,65535'],
            'scheme' => ['required_if:source,database', 'nullable', Rule::in(['smtp', 'smtps'])],
            'username' => ['nullable', 'string', 'max:320'],
            'password' => ['nullable', 'string', 'max:1024'],
            'clear_credentials' => ['required', 'boolean'],
            'from_address' => ['required_if:source,database', 'nullable', 'email', 'max:254'],
            'from_name' => ['nullable', 'string', 'max:100'],
            'otp_expiry_minutes' => ['required', 'integer', 'between:1,15'],
            'otp_resend_seconds' => ['required', 'integer', 'between:30,300'],
            'otp_max_attempts' => ['required', 'integer', 'between:1,10'],
        ]);

        if ($validator->fails()) {
            return back()->withErrors($validator, 'emailSettings');
        }

        $data = $validator->validated();
        $previous = $this->settings->getSmtpProfile();
        $profile = [...$previous, 'source' => $data['source']];
        $clear = (bool) $data['clear_credentials'];

        if ($data['source'] === 'database') {
            $endpoint = [
                'host' => strtolower($data['host']),
                'port' => (int) $data['port'],
                'scheme' => $data['scheme'],
            ];
            $sameEndpoint = array_intersect_key($previous, $endpoint) == $endpoint;
            $username = $data['username'] ?? ($sameEndpoint ? $previous['username'] ?? null : null);
            $password = $data['password'] ?? ($sameEndpoint ? $previous['password'] ?? null : null);

            if (! $clear && ($username === null || $password === null)) {
                return back()->withErrors([
                    'username' => 'Enter the SMTP username and password for this server.',
                ], 'emailSettings');
            }

            $profile = [
                'source' => $data['source'],
                ...$endpoint,
                'username' => $username,
                'password' => $password,
                'from_address' => $data['from_address'],
                'from_name' => $data['from_name'] ?? config('app.name'),
            ];
        }

        if ($clear) {
            unset($profile['username'], $profile['password']);
        }

        DB::transaction(function () use ($profile, $data): void {
            $this->settings->setMany('email', [
                SettingService::SMTP_PROFILE_KEY => json_encode($profile, JSON_THROW_ON_ERROR),
            ]);
            $this->settings->setMany('modules', [
                'module.online_ordering.otp_expiry_minutes' => (int) $data['otp_expiry_minutes'],
                'module.online_ordering.otp_resend_seconds' => (int) $data['otp_resend_seconds'],
                'module.online_ordering.otp_max_attempts' => (int) $data['otp_max_attempts'],
            ]);
        });
        $this->settings->forgetCache();

        return back()->with('success', 'Email settings saved.');
    }

    public function testConnection(): RedirectResponse
    {
        try {
            $this->email->testConnection();
        } catch (Throwable) {
            return back()->with('error', 'SMTP connection failed. Check the saved host, port, TLS mode, and credentials.');
        }

        return back()->with('success', 'SMTP connection successful.');
    }

    public function sendTestEmail(Request $request): RedirectResponse
    {
        $validator = Validator::make($request->all(), ['recipient' => ['required', 'email', 'max:254']]);

        if ($validator->fails()) {
            return back()->withErrors($validator, 'emailTest');
        }

        try {
            $this->email->send($validator->validated()['recipient'], new SettingsTestMail);
        } catch (Throwable) {
            return back()->with('error', 'Test email could not be sent. Check the SMTP settings and sender address.');
        }

        return back()->with('success', 'The SMTP server accepted the test email.');
    }
}
