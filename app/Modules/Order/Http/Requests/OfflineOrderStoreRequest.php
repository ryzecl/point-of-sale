<?php

namespace App\Modules\Order\Http\Requests;

use App\Contracts\AppSettingsStore;
use App\Contracts\CatalogGateway;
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
    public function rules(AppSettingsStore $settings, CatalogGateway $catalog): array
    {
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

        $cart = $this->input('cart', []);
        $requestedIds = is_array($cart)
            ? array_values(array_unique(array_filter(
                array_map(static fn ($line): int => is_array($line) && isset($line['id']) && is_numeric($line['id']) ? (int) $line['id'] : 0, $cart),
                static fn (int $id): bool => $id > 0,
            )))
            : [];
        $activeIds = $catalog->findActiveItemIds($requestedIds);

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
            'couponCode' => 'nullable|string|max:64',
            'cart' => 'required|array|min:1',
            'cart.*.id' => [
                'required',
                Rule::in($activeIds),
            ],
            'cart.*.quantity' => 'required|integer|min:1',
        ];
    }

    public function messages(): array
    {
        return [
            'cart.required' => 'Cart cannot be empty.',
            'cart.*.id.in' => 'One or more selected items are unavailable.',
            'paymentAmount.min' => 'Payment amount must be valid.',
            'tableNumber.required' => 'Table number is required.',
            'paymentMethod.in' => 'The selected payment method is currently disabled.',
        ];
    }
}
