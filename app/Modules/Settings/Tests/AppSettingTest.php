<?php

namespace App\Modules\Settings\Tests;

use App\Enums\PermissionName;
use App\Models\Role;
use App\Models\User;
use App\Modules\Settings\Models\AppSetting;
use App\Modules\Settings\Services\SettingService;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Spatie\Permission\Models\Permission;
use Tests\TestCase;

class AppSettingTest extends TestCase
{
    use RefreshDatabase;

    private User $superAdmin;

    private User $admin;

    private User $cashier;

    protected function setUp(): void
    {
        parent::setUp();

        Permission::firstOrCreate(['name' => PermissionName::SETTING_STORE_MANAGE->value]);
        Permission::firstOrCreate(['name' => PermissionName::SETTING_PAYMENT_MANAGE->value]);

        $superAdminRole = Role::firstOrCreate(['name' => 'super_admin']);
        $adminRole = Role::firstOrCreate(['name' => 'admin']);
        $adminRole->givePermissionTo(PermissionName::SETTING_STORE_MANAGE->value);
        $cashierRole = Role::firstOrCreate(['name' => 'cashier']);

        $this->superAdmin = User::factory()->create();
        $this->superAdmin->assignRole($superAdminRole);

        $this->admin = User::factory()->create();
        $this->admin->assignRole($adminRole);

        $this->cashier = User::factory()->create();
        $this->cashier->assignRole($cashierRole);
    }

    public function test_cashier_cannot_access_app_settings(): void
    {
        $this->actingAs($this->cashier)
            ->get(route('app-settings.index'))
            ->assertForbidden();
    }

    public function test_admin_can_update_store_and_tax_settings_but_not_payment_settings(): void
    {
        $this->actingAs($this->admin)
            ->get(route('app-settings.index'))
            ->assertOk();

        $this->actingAs($this->admin)
            ->put(route('app-settings.store.update'), [
                'name' => 'Kopi Nusantara',
                'address' => 'Jl. Sudirman No. 10',
                'phone' => '081234567890',
                'receipt_footer' => 'Terima kasih sudah mampir!',
                'show_cashier_on_receipt' => true,
                'show_table_on_receipt' => false,
            ])
            ->assertRedirect();

        $this->actingAs($this->admin)
            ->post(route('app-settings.payment.update'), [
                'cash_enabled' => true,
                'non_cash_enabled' => true,
                'active_provider' => 'manual_qris',
                'midtrans_is_production' => false,
            ])
            ->assertForbidden();
    }

    public function test_super_admin_payment_secret_is_encrypted_and_preserved_on_blank_update(): void
    {
        $secret = 'SB-Mid-server-super-secret-9876';

        $this->actingAs($this->superAdmin)
            ->post(route('app-settings.payment.update'), [
                'cash_enabled' => true,
                'non_cash_enabled' => true,
                'active_provider' => 'midtrans',
                'midtrans_is_production' => false,
                'midtrans_client_key' => 'SB-Mid-client-1234',
                'midtrans_server_key' => $secret,
                'midtrans_snap_url' => 'https://app.sandbox.midtrans.com/snap/snap.js',
            ])
            ->assertRedirect();

        $row = AppSetting::where('key', 'payment.midtrans.server_key')->firstOrFail();
        $this->assertTrue($row->is_encrypted);
        $this->assertNotEquals($secret, $row->value);

        $settings = app(SettingService::class);
        $this->assertEquals($secret, $settings->getMidtransConfig()['server_key']);
        $this->assertEquals('••••••••9876', $settings->getPaymentSettingsForAdmin()['midtrans']['server_key_masked']);

        // Updating with blank server key must keep the stored secret intact.
        $this->actingAs($this->superAdmin)
            ->post(route('app-settings.payment.update'), [
                'cash_enabled' => true,
                'non_cash_enabled' => true,
                'active_provider' => 'midtrans',
                'midtrans_is_production' => false,
                'midtrans_client_key' => 'SB-Mid-client-5678',
                'midtrans_server_key' => '',
                'midtrans_snap_url' => 'https://app.sandbox.midtrans.com/snap/snap.js',
            ])
            ->assertRedirect();

        $this->assertEquals($secret, $settings->getMidtransConfig()['server_key']);
        $this->assertEquals('SB-Mid-client-5678', $settings->getMidtransConfig()['client_key']);
    }

    public function test_env_fallback_is_used_when_database_key_is_absent(): void
    {
        config(['midtrans.server_key' => 'ENV-SERVER-KEY-001']);
        config(['midtrans.client_key' => 'ENV-CLIENT-KEY-001']);

        $config = app(SettingService::class)->getMidtransConfig();

        $this->assertEquals('ENV-SERVER-KEY-001', $config['server_key']);
        $this->assertEquals('ENV-CLIENT-KEY-001', $config['client_key']);
        $this->assertEquals('env', $config['server_key_source']);
        $this->assertEquals('ENV-SERVER-KEY-001', $config['signature_key']);
        $this->assertEquals('server_key', $config['signature_key_source']);
    }

    public function test_super_admin_signature_key_is_encrypted_preserved_cleared_and_falls_back_to_server_key(): void
    {
        $serverKey = 'Mid-server-test-1111';
        $signatureKey = 'Mid-sig-secret-2222';

        $this->actingAs($this->superAdmin)
            ->post(route('app-settings.payment.update'), [
                'cash_enabled' => true,
                'non_cash_enabled' => true,
                'active_provider' => 'midtrans',
                'midtrans_is_production' => false,
                'midtrans_client_key' => 'Mid-client-1234',
                'midtrans_server_key' => $serverKey,
                'midtrans_signature_key' => $signatureKey,
                'midtrans_snap_url' => 'https://app.sandbox.midtrans.com/snap/snap.js',
            ])
            ->assertRedirect();

        $row = AppSetting::where('key', 'payment.midtrans.signature_key')->firstOrFail();
        $this->assertTrue($row->is_encrypted);
        $this->assertNotEquals($signatureKey, $row->value);

        $settings = app(SettingService::class);
        $this->assertEquals($signatureKey, $settings->getMidtransConfig()['signature_key']);
        $this->assertEquals('database', $settings->getMidtransConfig()['signature_key_source']);
        $adminMidtrans = $settings->getPaymentSettingsForAdmin()['midtrans'];
        $this->assertTrue($adminMidtrans['has_signature_key']);
        $this->assertEquals('••••••••2222', $adminMidtrans['signature_key_masked']);

        // Blank signature key update preserves the stored secret.
        $this->actingAs($this->superAdmin)
            ->post(route('app-settings.payment.update'), [
                'cash_enabled' => true,
                'non_cash_enabled' => true,
                'active_provider' => 'midtrans',
                'midtrans_is_production' => false,
                'midtrans_client_key' => 'Mid-client-1234',
                'midtrans_server_key' => '',
                'midtrans_signature_key' => '',
                'midtrans_snap_url' => 'https://app.sandbox.midtrans.com/snap/snap.js',
            ])
            ->assertRedirect();

        $this->assertEquals($signatureKey, $settings->getMidtransConfig()['signature_key']);

        // Explicit clear falls back to server_key.
        $this->actingAs($this->superAdmin)
            ->post(route('app-settings.payment.update'), [
                'cash_enabled' => true,
                'non_cash_enabled' => true,
                'active_provider' => 'midtrans',
                'midtrans_is_production' => false,
                'midtrans_client_key' => 'Mid-client-1234',
                'midtrans_server_key' => '',
                'midtrans_signature_key' => '',
                'clear_midtrans_signature_key' => true,
                'midtrans_snap_url' => 'https://app.sandbox.midtrans.com/snap/snap.js',
            ])
            ->assertRedirect();

        $this->assertDatabaseMissing('app_settings', ['key' => 'payment.midtrans.signature_key']);
        $this->assertEquals($serverKey, $settings->getMidtransConfig()['signature_key']);
        $this->assertEquals('server_key', $settings->getMidtransConfig()['signature_key_source']);
        $this->assertFalse($settings->getPaymentSettingsForAdmin()['midtrans']['has_signature_key']);
    }
}
