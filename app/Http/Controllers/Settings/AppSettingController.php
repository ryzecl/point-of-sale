<?php

namespace App\Http\Controllers\Settings;

use App\Enums\PermissionName;
use App\Http\Controllers\Controller;
use App\Http\Requests\Settings\UpdateModulesSettingsRequest;
use App\Http\Requests\Settings\UpdatePaymentSettingsRequest;
use App\Http\Requests\Settings\UpdateStoreSettingsRequest;
use App\Http\Requests\Settings\UpdateTaxOrderSettingsRequest;
use App\Services\Payment\PaymentGatewayManager;
use App\Services\SettingService;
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
        private readonly PaymentGatewayManager $paymentGatewayManager,
        private readonly ModuleRegistry $modules,
    ) {}

    public function index(Request $request): Response
    {
        $user = $request->user();
        $canManageStore = $user->can(PermissionName::SETTING_STORE_MANAGE->value);
        $canManagePayment = $user->can(PermissionName::SETTING_PAYMENT_MANAGE->value);
        $canManageModules = $user->can(PermissionName::SETTING_MODULES_MANAGE->value);

        return Inertia::render('app-settings/Index', [
            'canManageStore' => $canManageStore,
            'canManagePayment' => $canManagePayment,
            'canManageModules' => $canManageModules,
            'storeSettings' => $canManageStore ? $this->settings->getStoreSettings() : null,
            'taxOrderSettings' => $canManageStore ? $this->settings->getTaxAndOrderSettings() : null,
            'paymentSettings' => $canManagePayment ? $this->settings->getPaymentSettingsForAdmin() : null,
            'availableProviders' => $canManagePayment ? $this->paymentGatewayManager->availableDrivers() : [],
            'modules' => $canManageModules ? $this->modules->toAdminArray() : [],
        ]);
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
        $gateway = $this->paymentGatewayManager->driver();
        $result = $gateway->testConnection();

        return back()->with('paymentTestResult', [
            'provider' => $gateway->key(),
            'label' => $gateway->label(),
            'ok' => $result['ok'],
            'message' => $result['message'],
        ]);
    }
}
