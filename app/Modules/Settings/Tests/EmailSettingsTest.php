<?php

namespace App\Modules\Settings\Tests;

use App\Enums\PermissionName;
use App\Models\Role;
use App\Models\User;
use App\Modules\Settings\Models\AppSetting;
use App\Modules\Settings\Services\Email\EmailManager;
use App\Modules\Settings\Services\Email\SettingsTestMail;
use App\Modules\Settings\Services\SettingService;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Mail\MailManager;
use Illuminate\Support\Facades\Cache;
use Inertia\Testing\AssertableInertia as Assert;
use RuntimeException;
use Spatie\Permission\Models\Permission;
use Symfony\Component\Mailer\Exception\TransportException;
use Tests\TestCase;

class EmailSettingsTest extends TestCase
{
    use RefreshDatabase;

    private User $superAdmin;

    protected function setUp(): void
    {
        parent::setUp();

        Permission::firstOrCreate(['name' => PermissionName::SETTING_MODULES_MANAGE->value]);
        $this->superAdmin = User::factory()->create();
        $this->superAdmin->assignRole(Role::firstOrCreate(['name' => 'super_admin']));
    }

    public function test_email_settings_and_test_actions_require_the_super_admin_role(): void
    {
        $admin = User::factory()->create();
        $admin->givePermissionTo(PermissionName::SETTING_MODULES_MANAGE->value);

        $this->actingAs($admin)->get(route('app-settings.index'))->assertInertia(
            fn (Assert $page) => $page->where('emailSettings', null),
        );
        $this->put(route('app-settings.email.update'), $this->profile())->assertForbidden();
        $this->post(route('app-settings.email.test-connection'))->assertForbidden();
        $this->post(route('app-settings.email.test-message'), ['recipient' => 'test@example.com'])->assertForbidden();
    }

    public function test_profile_secrets_are_encrypted_excluded_from_cache_and_never_shared(): void
    {
        $profile = $this->profile();
        $this->actingAs($this->superAdmin)->put(route('app-settings.email.update'), $profile)
            ->assertRedirect()->assertSessionHasNoErrors();

        $row = AppSetting::where('key', SettingService::SMTP_PROFILE_KEY)->firstOrFail();
        $this->assertTrue($row->is_encrypted);
        $this->assertStringNotContainsString($profile['password'], $row->value);
        $this->assertArrayNotHasKey(SettingService::SMTP_PROFILE_KEY, app(SettingService::class)->loadAll());
        $this->assertStringNotContainsString($profile['username'], json_encode(Cache::get(SettingService::CACHE_KEY)));

        $this->get(route('app-settings.index'))->assertInertia(
            fn (Assert $page) => $page
                ->where('appSettings.modules.online_ordering', false)
                ->where('emailSettings.ready', true)
                ->where('emailSettings.source', 'database')
                ->where('emailSettings.has_credentials', true)
                ->where('emailSettings.otp_expiry_minutes', 7)
                ->where('emailSettings.otp_resend_seconds', 75)
                ->where('emailSettings.otp_max_attempts', 4)
                ->missing('emailSettings.username')
                ->missing('emailSettings.password')
                ->missing('appSettings.email'),
        );
    }

    public function test_empty_credentials_preserve_the_profile_and_an_endpoint_change_requires_new_credentials(): void
    {
        $this->actingAs($this->superAdmin)->put(route('app-settings.email.update'), $this->profile())->assertRedirect();
        $blank = $this->profile(['username' => '', 'password' => '']);
        $this->put(route('app-settings.email.update'), [...$blank, 'from_name' => 'New name'])
            ->assertSessionHasNoErrors();

        $settings = app(SettingService::class);
        $this->assertSame('existing-smtp-password', $settings->getSmtpProfile()['password']);
        $this->assertSame('New name', $settings->getSmtpProfile()['from_name']);
        $this->put(route('app-settings.email.update'), [...$blank, 'host' => 'smtp2.example.com'])
            ->assertSessionHasErrorsIn('emailSettings', ['username']);
        $this->assertSame('smtp.example.com', $settings->getSmtpProfile()['host']);

        $this->put(route('app-settings.email.update'), [
            ...$blank,
            'port' => 465,
            'scheme' => 'smtps',
            'clear_credentials' => true,
        ])->assertSessionHasNoErrors();
        $this->assertArrayNotHasKey('password', $settings->getSmtpProfile());
        $this->assertArrayNotHasKey('username', $settings->getSmtpProfile());
        $this->assertFalse(app(EmailManager::class)->ready());
    }

    public function test_smtp_fallback_uses_the_environment_profile_without_database_credentials(): void
    {
        $mailer = app(EmailManager::class);
        config(['mail.default' => 'log']);
        $this->assertFalse($mailer->ready());

        $this->actingAs($this->superAdmin)->put(route('app-settings.email.update'), $this->profile())->assertRedirect();
        $this->put(route('app-settings.email.update'), $this->profile(['source' => 'env']))->assertSessionHasNoErrors();
        $this->assertFalse($mailer->ready());

        config([
            'mail.default' => 'smtp',
            'mail.mailers.smtp.url' => 'smtps://env-username:env-password@smtp-env.example.com:465',
            'mail.from.address' => 'sender-env@example.com',
            'mail.from.name' => 'Test Store',
        ]);
        $this->assertTrue($mailer->ready());

        $mail = app(MailManager::class);
        $builder = $this->mock(MailManager::class);
        $builder->shouldReceive('build')->once()->withArgs(fn (array $config): bool => $config['host'] === 'smtp-env.example.com'
            && $config['scheme'] === 'smtps'
            && $config['port'] === 465
            && $config['username'] === 'env-username'
            && $config['password'] === 'env-password'
            && $config['require_tls'] === true
            && $config['verify_peer'] === true)
            ->andReturnUsing(fn () => $mail->build(['transport' => 'array']));

        // An in-memory transport verifies that the mailable renders without contacting a server.
        app(EmailManager::class)->send('recipient@example.com', new SettingsTestMail);
    }

    public function test_invalid_otp_limits_and_smtp_configuration_never_flash_credentials(): void
    {
        $this->actingAs($this->superAdmin)
            ->put(route('app-settings.email.update'), $this->profile([
                'host' => 'smtp://smtp.example.com',
                'otp_expiry_minutes' => 16,
                'otp_resend_seconds' => 29,
                'otp_max_attempts' => 11,
            ]))
            ->assertSessionHasErrorsIn('emailSettings', ['host', 'otp_expiry_minutes', 'otp_resend_seconds', 'otp_max_attempts'])
            ->assertSessionMissing('_old_input');
        $this->assertSame([], app(SettingService::class)->getSmtpProfile());
    }

    public function test_test_connection_and_message_use_saved_sender_and_sanitize_errors(): void
    {
        $manager = $this->mock(EmailManager::class);
        $manager->shouldReceive('testConnection')->once()->andThrow(new TransportException('private SMTP details'));
        $manager->shouldReceive('send')->once()->with('recipient@example.com', \Mockery::type(SettingsTestMail::class));
        $manager->shouldReceive('send')->once()->with('rejected@example.com', \Mockery::type(SettingsTestMail::class))
            ->andThrow(new RuntimeException('private sender details'));

        $this->actingAs($this->superAdmin)
            ->post(route('app-settings.email.test-connection'))
            ->assertSessionHas('error', 'SMTP connection failed. Check the saved host, port, TLS mode, and credentials.');
        $this->post(route('app-settings.email.test-message'), ['recipient' => 'recipient@example.com'])
            ->assertSessionHas('success', 'The SMTP server accepted the test email.');
        $this->post(route('app-settings.email.test-message'), ['recipient' => 'rejected@example.com'])
            ->assertSessionHas('error', 'Test email could not be sent. Check the SMTP settings and sender address.');
        $this->post(route('app-settings.email.test-message'), ['recipient' => 'invalid'])
            ->assertSessionHasErrorsIn('emailTest', ['recipient']);
        $this->post(route('app-settings.email.test-message'), ['recipient' => 'recipient@example.com'])
            ->assertTooManyRequests();
    }

    /** @param array<string, mixed> $overrides */
    private function profile(array $overrides = []): array
    {
        return [
            'source' => 'database',
            'host' => 'smtp.example.com',
            'port' => 587,
            'scheme' => 'smtp',
            'username' => 'existing-smtp-user',
            'password' => 'existing-smtp-password',
            'from_address' => 'sender@example.com',
            'from_name' => 'Store',
            'clear_credentials' => false,
            'otp_expiry_minutes' => 7,
            'otp_resend_seconds' => 75,
            'otp_max_attempts' => 4,
            ...$overrides,
        ];
    }
}
