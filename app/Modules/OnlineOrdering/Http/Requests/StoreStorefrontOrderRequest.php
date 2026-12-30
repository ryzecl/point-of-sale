<?php

namespace App\Modules\OnlineOrdering\Http\Requests;

use App\Services\SettingService;
use App\Support\Modules\ModuleRegistry;
use Illuminate\Contracts\Validation\ValidationRule;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class StoreStorefrontOrderRequest extends FormRequest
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
        $paymentSettings = app(SettingService::class)->getPaymentSettingsPublic();
        $requireOnline = app(ModuleRegistry::class)->getOptionBool('online_ordering', 'require_online_payment', false);

        $allowedMethods = [];

        if ($requireOnline && $paymentSettings['non_cash_enabled']) {
            $allowedMethods[] = 'transfer';
        } else {
            if ($paymentSettings['cash_enabled']) {
                $allowedMethods[] = 'cash';
            }

            if ($paymentSettings['non_cash_enabled']) {
                $allowedMethods[] = 'transfer';
            }
        }

        if ($allowedMethods === []) {
            $allowedMethods = ['cash'];
        }

        return [
            'customerName' => ['required', 'string', 'max:100'],
            'orderType' => ['required', Rule::in(['takeaway', 'dine_in'])],
            'tableNumber' => ['required_if:orderType,dine_in', 'nullable', 'integer', 'min:1', 'max:999'],
            'paymentMethod' => ['required', Rule::in($allowedMethods)],
            'note' => ['nullable', 'string', 'max:255'],
            'cart' => ['required', 'array', 'min:1'],
            'cart.*.id' => [
                'required',
                Rule::exists('items', 'id')->where('is_active', true)->whereNull('deleted_at'),
            ],
            'cart.*.quantity' => ['required', 'integer', 'min:1', 'max:99'],
        ];
    }

    public function messages(): array
    {
        return [
            'tableNumber.required_if' => 'Table number is required for dine-in orders.',
            'paymentMethod.in' => 'Online payment is required for storefront orders.',
        ];
    }
}
