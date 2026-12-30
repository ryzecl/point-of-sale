<?php

namespace App\Modules\OnlineOrdering\Services;

use App\Contracts\OrderingGateway;
use App\DTOs\Ordering\OrderDetailData;
use App\DTOs\Ordering\OrderSummaryData;
use App\Modules\OnlineOrdering\Models\GuestPurchase;
use Illuminate\Contracts\Session\Session;
use Illuminate\Database\Eloquent\Builder;

class GuestOrderHistory
{
    public const SESSION_KEY = 'online_ordering.guest_orders';

    public function __construct(
        private readonly OrderingGateway $ordering,
        private readonly GuestEmailSettings $settings,
        private readonly GuestVerification $verification,
    ) {}

    public function remember(Session $session, int $orderId, string $publicId, ?string $tableToken): void
    {
        $session->put(self::SESSION_KEY.'.'.$publicId, [
            'order_id' => $orderId,
            'table_token' => $tableToken,
        ]);
    }

    /** @return list<array{id: string, order: OrderSummaryData}> */
    public function all(Session $session): array
    {
        $entries = $session->get(self::SESSION_KEY, []);
        $verified = $this->verifiedPurchases($session);

        if ($verified !== null) {
            foreach ($verified->pluck('order_id', 'public_id') as $id => $orderId) {
                $entries[$id] ??= ['order_id' => (int) $orderId];
            }
        }

        if ($entries === []) {
            return [];
        }

        $ids = array_flip(array_map(static fn (array $entry): int => (int) $entry['order_id'], $entries));

        return array_map(
            static fn (OrderSummaryData $order): array => ['id' => $ids[$order->id], 'order' => $order],
            $this->ordering->findOrdersByIds(array_keys($ids)),
        );
    }

    /** @return array{order: OrderDetailData, tableToken: ?string} */
    public function find(Session $session, string $publicId): array
    {
        $entry = $session->get(self::SESSION_KEY.'.'.$publicId);
        $orderId = $entry['order_id'] ?? $this->verifiedPurchases($session)?->where('public_id', $publicId)->value('order_id');

        abort_if($orderId === null, 404);

        $order = $this->ordering->findOrderDetail((int) $orderId);

        abort_if($order === null, 404);

        return [
            'order' => $order,
            'tableToken' => $entry['table_token'] ?? null,
        ];
    }

    private function verifiedPurchases(Session $session): ?Builder
    {
        if (! $this->settings->historyEnabled() || ! ($email = $this->verification->verifiedEmail($session))) {
            return null;
        }

        return GuestPurchase::query()
            ->where('email_key', GuestPurchase::lookupKey($email));
    }
}
