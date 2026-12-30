<?php

namespace App\Modules\OnlineOrdering\Http\Requests;

use App\Modules\OnlineOrdering\Services\StorePinService;
use App\Services\SettingService;
use App\Support\Modules\ModuleRegistry;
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
        $requirePin = app(ModuleRegistry::class)->getOptionBool('online_ordering', 'require_table_pin', false);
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

        $rules = [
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

        if ($requirePin) {
            $rules['storePin'] = [
                'required',
                'digits:4',
                function (string $attribute, mixed $value, \Closure $fail): void {
                    if (! app(StorePinService::class)->verify((string) $value)) {
                        $fail("Invalid store PIN. Ask staff for today's 4-digit code.");
                    }
                },
            ];
        }

        return $rules;
    }
}
