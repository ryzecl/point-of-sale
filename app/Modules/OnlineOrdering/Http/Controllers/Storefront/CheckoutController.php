<?php

namespace App\Modules\OnlineOrdering\Http\Controllers\Storefront;

use App\Contracts\AppSettingsStore;
use App\Contracts\CatalogGateway;
use App\DTOs\Catalog\CatalogItemData;
use App\Http\Controllers\Controller;
use App\Modules\OnlineOrdering\Actions\SubmitPublicOrder;
use App\Modules\OnlineOrdering\Http\Requests\StorePublicOrderRequest;
use App\Modules\OnlineOrdering\Http\Requests\StoreStorefrontOrderRequest;
use App\Modules\OnlineOrdering\Services\GuestVerification;
use App\Modules\OnlineOrdering\Services\PublicOrderingSettings;
use App\Modules\OnlineOrdering\Services\TableTokenService;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Validator;
use Inertia\Inertia;
use Inertia\Response;

class CheckoutController extends Controller
{
    public function __construct(
        private readonly PublicOrderingSettings $ordering,
        private readonly AppSettingsStore $settings,
        private readonly TableTokenService $tables,
        private readonly CatalogGateway $catalog,
        private readonly SubmitPublicOrder $submitOrder,
    ) {}

    public function show(Request $request, GuestVerification $verification): Response
    {
        $token = $request->query('table');
        $table = null;

        if ($token !== null) {
            abort_unless(is_string($token) && strlen($token) <= 255, 404);
            $table = $this->tables->resolveValidToken($token);
            abort_if($table === null, 404, 'This table link is inactive or expired. Ask staff for a new link.');
        } else {
            abort_unless($this->ordering->allowsOpenCheckout(), 403, 'Storefront checkout is disabled. Please scan a table QR code inside the store.');
        }

        $validator = Validator::make($request->query(), [
            'items' => ['sometimes', 'array', 'list', 'max:100'],
            'items.*' => ['required', 'integer', 'min:1', 'distinct'],
        ])->stopOnFirstFailure();
        abort_if($validator->fails(), 422, 'The checkout item list is invalid.');

        $requestedItemIds = array_map('intval', $validator->validated()['items'] ?? []);
        $items = array_map(
            static fn (CatalogItemData $item): array => $item->toArray(),
            $this->catalog->findActiveItemsByIds($requestedItemIds),
        );

        return Inertia::render('OnlineOrdering::public/checkout/Index', [
            'token' => $table?->token,
            'emailVerification' => $verification->props($request->session(), 'checkout', $table !== null),
            'tableNumber' => $table?->table_number,
            'taxSettings' => $this->settings->getTaxAndOrderSettings(),
            'paymentAvailability' => $this->ordering->paymentAvailability(),
            'requireStorePin' => $this->ordering->requiresStorePin(),
            'requireOnlinePayment' => $table === null && $this->ordering->requiresOnlinePayment(),
            'requestedItemIds' => $requestedItemIds,
            'items' => $items,
        ]);
    }

    public function store(StoreStorefrontOrderRequest $request): RedirectResponse
    {
        $data = $request->validated();
        $tableNumber = $data['orderType'] === 'dine_in' ? (int) $data['tableNumber'] : 0;
        $publicId = ($this->submitOrder)($request->session(), $data, $tableNumber);

        return to_route('online-ordering.orders.success', ['id' => $publicId]);
    }

    public function storeForTable(StorePublicOrderRequest $request, string $token): RedirectResponse
    {
        $table = $this->tables->resolveValidToken($token);

        if ($table === null) {
            return to_route('online-ordering.public.show', ['token' => $token]);
        }

        $publicId = ($this->submitOrder)($request->session(), $request->validated(), $table->table_number, $table->token);

        return to_route('online-ordering.orders.success', ['id' => $publicId]);
    }
}
