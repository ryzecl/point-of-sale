<?php

namespace App\Modules\Order\Services;

use App\Contracts\CatalogGateway;
use App\Contracts\OrderingGateway;
use App\Contracts\PaymentGateway;
use App\DTOs\Ordering\OrderDetailData;
use App\DTOs\Ordering\OrderLineItemData;
use App\DTOs\Ordering\OrderSummaryData;
use App\DTOs\Ordering\PendingPaymentData;
use App\DTOs\Ordering\PublicOrderRequestData;
use App\DTOs\Payment\NormalizedPaymentWebhook;
use App\Enums\OrderStatus;
use App\Enums\PaymentFlow;
use App\Models\User;
use App\Modules\Order\Models\Order;
use App\Modules\Order\Models\OrderItem;
use Closure;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Validation\ValidationException;

class CoreOrderingGateway implements OrderingGateway
{
    public function __construct(
        private readonly OrderService $orders,
        private readonly CatalogGateway $catalog,
        private readonly PaymentGateway $paymentGateway,
    ) {}

    public function placePublicOrder(
        PublicOrderRequestData $request,
        ?Closure $afterOrderCreatedInTransaction = null,
    ): OrderDetailData {
        $operatorId = $this->resolveOperatorId();

        if ($operatorId === null) {
            throw ValidationException::withMessages([
                'message' => 'Store operator account is not available. Please order at the cashier counter.',
            ]);
        }

        $recordPurchase = $afterOrderCreatedInTransaction === null
            ? null
            : static function (Order $order) use ($afterOrderCreatedInTransaction): void {
                $afterOrderCreatedInTransaction((int) $order->getKey());
            };

        $result = $this->orders->createPublicOrder(
            [
                'customerName' => $request->customerName,
                'paymentMethod' => $request->paymentMethod,
                'note' => $request->note,
                'couponCode' => $request->couponCode,
                'cart' => $request->cart,
            ],
            $request->tableNumber,
            $operatorId,
            $recordPurchase,
        );

        return $this->toOrderDetail($result['order']);
    }

    public function findOrdersByIds(array $orderIds): array
    {
        if ($orderIds === []) {
            return [];
        }

        return Order::query()
            ->select(['id', 'order_code', 'status', 'created_at', 'grand_total', 'table_number', 'payment_method'])
            ->whereKey($orderIds)
            ->latest('id')
            ->get()
            ->map(static fn (Order $order): OrderSummaryData => new OrderSummaryData(
                id: (int) $order->getKey(),
                orderCode: $order->order_code,
                status: $order->status,
                createdAt: $order->created_at,
                grandTotal: (float) $order->grand_total,
                tableNumber: (int) $order->table_number,
                paymentMethod: $order->payment_method,
            ))
            ->all();
    }

    public function findOrderDetail(int $orderId): ?OrderDetailData
    {
        $order = Order::query()
            ->with('orderItems')
            ->find($orderId);

        return $order === null ? null : $this->toOrderDetail($order);
    }

    public function getPublicPaymentClientConfig(string $provider): ?array
    {
        if (! $this->paymentGateway->hasDriver($provider)) {
            return null;
        }

        return $this->paymentGateway->getClientConfig($provider);
    }

    public function handlePaymentWebhook(NormalizedPaymentWebhook $event): array
    {
        return $this->orders->handlePaymentWebhook($event);
    }

    private function toOrderDetail(Order $order): OrderDetailData
    {
        $order->loadMissing('orderItems');

        $itemIds = $order->orderItems
            ->pluck('item_id')
            ->map(static fn ($id): int => (int) $id)
            ->unique()
            ->values()
            ->all();
        $catalogItems = $this->catalog->findItemsByIdsIncludingTrashed($itemIds);

        $items = $order->orderItems
            ->map(static fn (OrderItem $item): OrderLineItemData => new OrderLineItemData(
                name: $catalogItems[(int) $item->item_id]->name ?? 'Unavailable item',
                quantity: (int) $item->quantity,
                price: (float) $item->price,
                tax: (float) $item->tax,
                totalPrice: (float) $item->total_price,
            ))
            ->all();

        return new OrderDetailData(
            id: (int) $order->getKey(),
            orderCode: $order->order_code,
            status: $order->status,
            createdAt: $order->created_at,
            subtotal: (float) $order->subtotal,
            tax: (float) $order->tax,
            grandTotal: (float) $order->grand_total,
            tableNumber: (int) $order->table_number,
            paymentMethod: $order->payment_method,
            items: $items,
            pendingPayment: $this->toPendingPayment($order),
            discount: (float) $order->discount,
            couponCode: $order->coupon_code,
        );
    }

    private function toPendingPayment(Order $order): ?PendingPaymentData
    {
        if ($order->status !== OrderStatus::PENDING || $order->payment_method !== 'transfer') {
            return null;
        }

        $payload = $order->payment_payload ?? [];
        $flow = PaymentFlow::tryFrom($payload['flow'] ?? '');

        if ($flow === null || $order->payment_provider === null) {
            return null;
        }

        return new PendingPaymentData(
            provider: $order->payment_provider,
            flow: $flow->value,
            snapToken: $flow === PaymentFlow::SNAP_POPUP ? $order->snap_token : null,
            checkoutUrl: $flow === PaymentFlow::REDIRECT_URL ? ($payload['checkoutUrl'] ?? null) : null,
            qrImageUrl: $flow === PaymentFlow::QR_DISPLAY ? ($payload['qrImageUrl'] ?? null) : null,
            instructions: $payload['instructions'] ?? null,
        );
    }

    private function resolveOperatorId(): ?int
    {
        foreach (['super_admin', 'admin', 'cashier'] as $role) {
            $userId = User::query()
                ->whereHas('roles', static fn (Builder $roles) => $roles
                    ->where('name', $role)
                    ->where('guard_name', 'web'))
                ->orderBy('id')
                ->value('id');

            if ($userId !== null) {
                return (int) $userId;
            }
        }

        $userId = User::query()->orderBy('id')->value('id');

        return $userId !== null ? (int) $userId : null;
    }
}
