<?php

namespace App\Modules\OnlineOrdering\Http\Requests;

use App\Services\SettingService;
use Illuminate\Contracts\Validation\ValidationRule;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class StorePublicOrderRequest extends FormRequest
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
            'customerName' => ['required', 'string', 'max:100'],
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
}
