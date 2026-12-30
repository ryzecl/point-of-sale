<?php

namespace App\Http\Requests;

use App\Services\SettingService;
use Illuminate\Contracts\Validation\ValidationRule;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class OfflineOrderStoreRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    /**
     * @return array<string, ValidationRule|array<mixed>|string>
     */
    public function rules(): array
    {
        $settings = app(SettingService::class);
        $taxSettings = $settings->getTaxAndOrderSettings();
        $paymentSettings = $settings->getPaymentSettingsPublic();

        $allowedMethods = [];

        if ($paymentSettings['cash_enabled']) {
            $allowedMethods[] = 'cash';
        }

        if ($paymentSettings['non_cash_enabled']) {
            $allowedMethods[] = 'transfer';
        }

        if ($allowedMethods === []) {
            $allowedMethods = ['cash'];
        }

        return [
            'customerName' => 'required|string|max:100',
            'paymentMethod' => ['required', Rule::in($allowedMethods)],
            'paymentAmount' => $this->paymentMethod === 'cash'
                ? 'required|numeric|min:0'
                : 'nullable|numeric|min:0',
            'tableNumber' => $taxSettings['require_table_number']
                ? 'required|integer|min:1'
                : 'nullable|integer|min:0',
            'note' => 'nullable|string|max:255',
            'cart' => 'required|array|min:1',
            'cart.*.id' => [
                'required',
                Rule::exists('items', 'id')->where('is_active', true)->whereNull('deleted_at'),
            ],
            'cart.*.quantity' => 'required|integer|min:1',
        ];
    }

    public function messages(): array
    {
        return [
            'cart.required' => 'Cart cannot be empty.',
            'cart.*.id.exists' => 'One or more selected items are unavailable.',
            'paymentAmount.min' => 'Payment amount must be valid.',
            'tableNumber.required' => 'Table number is required.',
            'paymentMethod.in' => 'The selected payment method is currently disabled.',
        ];
    }
}
