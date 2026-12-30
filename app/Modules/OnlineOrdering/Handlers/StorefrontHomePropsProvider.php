<?php

namespace App\Modules\OnlineOrdering\Handlers;

use App\Modules\OnlineOrdering\Http\Resources\GuestOrderResource;
use App\Modules\OnlineOrdering\Services\GuestOrderHistory;
use App\Modules\OnlineOrdering\Services\PublicOrderingSettings;
use App\Support\Modules\Contracts\HomePagePropsProvider;
use Illuminate\Http\Request;

class StorefrontHomePropsProvider implements HomePagePropsProvider
{
    public function __construct(
        private readonly GuestOrderHistory $history,
        private readonly PublicOrderingSettings $ordering,
    ) {}

    public function moduleKey(): string
    {
        return 'online_ordering';
    }

    /**
     * @return array<string, mixed>
     */
    public function homePageProps(Request $request): array
    {
        $entries = $this->history->all($request->session());
        $orders = array_map(
            static fn (array $entry): array => (new GuestOrderResource($entry['order'], $entry['id']))->resolve($request),
            $entries,
        );

        $activeOrdersCount = count(array_filter(
            $orders,
            static fn (array $order): bool => in_array($order['status'] ?? '', ['pending', 'settlement', 'cooked'], true),
        ));

        return [
            'onlineOrdering' => [
                'menuUrl' => route('online-ordering.storefront.index', absolute: false),
                'ordersUrl' => route('online-ordering.orders.index', absolute: false),
                'checkoutAllowed' => $this->ordering->allowsOpenCheckout(),
                'ordersCount' => count($orders),
                'activeOrdersCount' => $activeOrdersCount,
                'recentOrders' => array_slice($orders, 0, 5),
            ],
        ];
    }
}
