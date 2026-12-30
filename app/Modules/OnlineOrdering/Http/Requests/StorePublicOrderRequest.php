<?php

namespace App\Modules\OnlineOrdering\Http\Requests;

use App\Contracts\CatalogGateway;
use App\Modules\OnlineOrdering\Services\GuestEmailSettings;
use App\Modules\OnlineOrdering\Services\PublicOrderingSettings;
use App\Modules\OnlineOrdering\Services\StorePinService;
use Closure;
use Illuminate\Contracts\Validation\ValidationRule;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class StorePublicOrderRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    /** @return array<string, ValidationRule|array<mixed>|string> */
    public function rules(
        PublicOrderingSettings $ordering,
        StorePinService $pin,
        CatalogGateway $catalog,
    ): array {
        $cart = $this->input('cart', []);
        $requestedIds = is_array($cart)
            ? array_values(array_unique(array_filter(
                array_map(static fn ($line): int => is_array($line) && isset($line['id']) && is_numeric($line['id']) ? (int) $line['id'] : 0, $cart),
                static fn (int $id): bool => $id > 0,
            )))
            : [];
        $activeIds = $catalog->findActiveItemIds($requestedIds);

        $rules = [
            'customerName' => ['required', 'string', 'max:100'],
            'paymentMethod' => ['required', Rule::in($ordering->allowedPaymentMethods($this->isStorefront()))],
            'note' => ['nullable', 'string', 'max:255'],
            'couponCode' => ['nullable', 'string', 'max:64'],
            'cart' => ['required', 'array', 'list', 'min:1', 'max:100'],
            'cart.*.id' => [
                'required',
                'integer',
                'distinct',
                Rule::in($activeIds),
            ],
            'cart.*.quantity' => ['required', 'integer', 'min:1', 'max:99'],
        ];

        $emails = app(GuestEmailSettings::class);

        if ($emails->notificationsEnabled()) {
            $rules['customerEmail'] = [
                $emails->requiresEmail(! $this->isStorefront()) ? 'required' : 'nullable',
                'string', 'max:254', 'email:rfc',
            ];
        }

        if ($ordering->requiresStorePin()) {
            $rules['storePin'] = [
                'required',
                'digits:4',
                function (string $attribute, mixed $value, Closure $fail) use ($pin): void {
                    if (! $pin->verify((string) $value)) {
                        $fail("Invalid store PIN. Ask staff for today's 4-digit code.");
                    }
                },
            ];
        }

        return $rules;
    }

    protected function isStorefront(): bool
    {
        return false;
    }
}
