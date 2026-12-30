<?php

namespace App\Modules\Settings\Http\Controllers;

use App\Contracts\PaymentGateway;
use App\Enums\PermissionName;
use App\Http\Controllers\Controller;
use App\Modules\Settings\Http\Requests\UpdateModulesSettingsRequest;
use App\Modules\Settings\Http\Requests\UpdatePaymentSettingsRequest;
use App\Modules\Settings\Http\Requests\UpdateStoreSettingsRequest;
use App\Modules\Settings\Http\Requests\UpdateTaxOrderSettingsRequest;
use App\Modules\Settings\Services\Email\EmailManager;
use App\Modules\Settings\Services\SettingService;
use App\Support\Modules\ModuleRegistry;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;
use Inertia\Inertia;
use Inertia\Response;

class AppSettingController extends Controller
{
    public function __construct(
        private readonly SettingService $settings,
        private readonly PaymentGateway $paymentGateway,
        private readonly ModuleRegistry $modules,
        private readonly EmailManager $email,
    ) {}

    public function index(Request $request): Response
    {
        $user = $request->user();
        $canManageStore = $user->can(PermissionName::SETTING_STORE_MANAGE->value);
        $canManagePayment = $user->can(PermissionName::SETTING_PAYMENT_MANAGE->value);
        $canManageModules = $user->can(PermissionName::SETTING_MODULES_MANAGE->value);
        $canManageEmail = $canManageModules && $user->hasRole('super_admin');

        return Inertia::render('Settings::Index', [
            'canManageStore' => $canManageStore,
            'canManagePayment' => $canManagePayment,
            'canManageModules' => $canManageModules,
            'storeSettings' => $canManageStore ? $this->settings->getStoreSettings() : null,
            'taxOrderSettings' => $canManageStore ? $this->settings->getTaxAndOrderSettings() : null,
            'paymentSettings' => $canManagePayment ? $this->settings->getPaymentSettingsForAdmin() : null,
            'availableProviders' => $canManagePayment ? $this->paymentGateway->availableDrivers() : [],
            'modules' => $canManageModules ? $this->modules->toAdminArray() : [],
            'emailSettings' => $canManageEmail ? $this->emailSettings() : null,
        ]);
    }

    /** @return array<string, mixed> */
    private function emailSettings(): array
    {
        $profile = $this->settings->getSmtpProfile();

        return [
            'ready' => $this->email->ready(),
            'source' => $profile['source'] ?? 'env',
            'host' => $profile['host'] ?? '',
            'port' => $profile['port'] ?? 587,
            'scheme' => $profile['scheme'] ?? 'smtp',
            'from_address' => $profile['from_address'] ?? '',
            'from_name' => $profile['from_name'] ?? $this->settings->getStoreSettings()['name'],
            'has_credentials' => isset($profile['username'], $profile['password']),
            'otp_expiry_minutes' => (int) $this->settings->get('module.online_ordering.otp_expiry_minutes', 5),
            'otp_resend_seconds' => (int) $this->settings->get('module.online_ordering.otp_resend_seconds', 60),
            'otp_max_attempts' => (int) $this->settings->get('module.online_ordering.otp_max_attempts', 5),
        ];
    }

    public function updateStore(UpdateStoreSettingsRequest $request): RedirectResponse
    {
        $validated = $request->validated();

        $this->settings->setMany('store', [
            'store.name' => $validated['name'],
            'store.address' => $validated['address'] ?? '',
            'store.phone' => $validated['phone'] ?? '',
            'store.receipt_footer' => $validated['receipt_footer'] ?? '',
            'store.show_cashier_on_receipt' => $validated['show_cashier_on_receipt'],
            'store.show_table_on_receipt' => $validated['show_table_on_receipt'],
        ]);

        return back()->with('success', 'Store and receipt settings updated successfully.');
    }

    public function updateTaxOrder(UpdateTaxOrderSettingsRequest $request): RedirectResponse
    {
        $validated = $request->validated();

        $this->settings->setMany('tax_order', [
            'tax.enabled' => $validated['tax_enabled'],
            'tax.rate' => $validated['tax_rate'],
            'tax.label' => $validated['tax_label'],
            'order.prefix' => strtoupper($validated['order_prefix']),
            'order.require_table_number' => $validated['require_table_number'],
            'inventory.default_min_stock' => $validated['default_min_stock'],
        ]);

        return back()->with('success', 'Tax and cashier rules updated successfully.');
    }

    public function updatePayment(UpdatePaymentSettingsRequest $request): RedirectResponse
    {
        $validated = $request->validated();
        $clearKeys = [];

        if (! empty($validated['clear_midtrans_server_key'])) {
            $clearKeys[] = 'payment.midtrans.server_key';
        }

        if (! empty($validated['clear_midtrans_signature_key'])) {
            $clearKeys[] = 'payment.midtrans.signature_key';
        }

        $isProduction = (bool) $validated['midtrans_is_production'];
        $defaultSnapUrl = $isProduction
            ? SettingService::DEFAULT_SNAP_PRODUCTION_URL
            : SettingService::DEFAULT_SNAP_SANDBOX_URL;

        $values = [
            'payment.cash_enabled' => (bool) $validated['cash_enabled'],
            'payment.non_cash_enabled' => (bool) $validated['non_cash_enabled'],
            'payment.active_provider' => $validated['active_provider'],
            'payment.midtrans.is_production' => $isProduction,
            'payment.midtrans.client_key' => $validated['midtrans_client_key'] ?? '',
            'payment.midtrans.server_key' => $validated['midtrans_server_key'] ?? null,
            'payment.midtrans.signature_key' => $validated['midtrans_signature_key'] ?? null,
            'payment.midtrans.snap_url' => ($validated['midtrans_snap_url'] ?? '') !== ''
                ? $validated['midtrans_snap_url']
                : $defaultSnapUrl,
            'payment.manual_qris.label' => $validated['manual_qris_label'] ?? 'QRIS Toko',
            'payment.manual_qris.instructions' => $validated['manual_qris_instructions'] ?? '',
        ];

        $existingPath = (string) $this->settings->get('payment.manual_qris.image_path', '');

        if ($request->hasFile('manual_qris_image')) {
            if ($existingPath !== '') {
                Storage::disk('public')->delete($existingPath);
            }

            $values['payment.manual_qris.image_path'] = $request->file('manual_qris_image')->store('settings/qris', 'public');
        } elseif (! empty($validated['remove_manual_qris_image'])) {
            if ($existingPath !== '') {
                Storage::disk('public')->delete($existingPath);
            }

            $clearKeys[] = 'payment.manual_qris.image_path';
        }

        $this->settings->setMany('payment', $values, $clearKeys);

        return back()->with('success', 'Payment gateway settings updated successfully.');
    }

    public function updateModules(UpdateModulesSettingsRequest $request): RedirectResponse
    {
        $validated = $request->validated();

        $this->modules->setMany(
            $validated['modules'],
            $validated['options'] ?? [],
        );

        return back()->with('success', 'Feature modules updated successfully.');
    }

    public function testPaymentConnection(): RedirectResponse
    {
        return back()->with('paymentTestResult', $this->paymentGateway->testConnection());
    }
}
