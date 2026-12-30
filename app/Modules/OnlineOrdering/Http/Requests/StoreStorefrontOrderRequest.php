<?php

namespace App\Modules\OnlineOrdering\Http\Requests;

use App\Contracts\CatalogGateway;
use App\Modules\OnlineOrdering\Services\PublicOrderingSettings;
use App\Modules\OnlineOrdering\Services\StorePinService;
use Illuminate\Contracts\Validation\ValidationRule;
use Illuminate\Validation\Rule;

class StoreStorefrontOrderRequest extends StorePublicOrderRequest
{
    public function authorize(): bool
    {
        return app(PublicOrderingSettings::class)->allowsOpenCheckout();
    }

    /** @return array<string, ValidationRule|array<mixed>|string> */
    public function rules(
        PublicOrderingSettings $ordering,
        StorePinService $pin,
        CatalogGateway $catalog,
    ): array {
        return parent::rules($ordering, $pin, $catalog) + [
            'orderType' => ['required', Rule::in(['takeaway', 'dine_in'])],
            'tableNumber' => ['required_if:orderType,dine_in', 'nullable', 'integer', 'min:1', 'max:999'],
        ];
    }

    /** @return array<string, string> */
    public function messages(): array
    {
        return [
            'tableNumber.required_if' => 'Table number is required for dine-in orders.',
            'paymentMethod.in' => app(PublicOrderingSettings::class)->requiresOnlinePayment()
                ? 'Online payment is required for storefront orders.'
                : 'Choose an available payment method.',
        ];
    }

    protected function isStorefront(): bool
    {
        return true;
    }
}
