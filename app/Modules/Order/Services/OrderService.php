<?php

namespace App\Modules\Order\Services;

use App\Contracts\AppSettingsStore;
use App\Contracts\CashDrawerGateway;
use App\Contracts\CatalogGateway;
use App\Contracts\DiscountGateway;
use App\Contracts\PaymentGateway;
use App\DTOs\Catalog\ReservedItemLineData;
use App\DTOs\Payment\NormalizedPaymentWebhook;
use App\DTOs\Payment\PaymentCheckoutResult;
use App\DTOs\Payment\PaymentOrderData;
use App\DTOs\Payment\PaymentOrderItemData;
use App\Enums\NormalizedWebhookStatus;
use App\Enums\OrderStatus;
use App\Events\OrderPaid;
use App\Events\OrderPlaced;
use App\Events\OrderStatusChanged;
use App\Models\User;
use App\Modules\Order\Models\Order;
use App\Support\Modules\ModuleRegistry;
use Closure;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;

class OrderService
{
    public const TAX_RATE = 0.10;

    public function __construct(
        private readonly AppSettingsStore $settings,
        private readonly CashDrawerGateway $cashDrawer,
        private readonly PaymentGateway $paymentGateway,
        private readonly CatalogGateway $catalog,
        private readonly DiscountGateway $discounts,
        private readonly ModuleRegistry $modules,
    ) {}

    public function applyFilters(Builder $query, array $filters): Builder
    {
        return $query
            ->when($filters['search'] ?? null, function ($q, $search) {
                $q->where(function ($sub) use ($search) {
                    $sub->where('customer_name', 'like', "%{$search}%")
                        ->orWhere('order_code', 'like', "%{$search}%");
                });
            })
            ->when($filters['status'] ?? null, function ($q, $status) {
                if (is_string($status) && str_contains($status, ',')) {
                    $q->whereIn('status', explode(',', $status));
                } else {
                    $q->where('status', $status);
                }
            })
            ->when($filters['date'] ?? null, fn ($q, $date) => $q->whereDate('created_at', $date))
            ->when($filters['date_from'] ?? null, fn ($q, $date) => $q->whereDate('created_at', '>=', $date))
            ->when($filters['date_to'] ?? null, fn ($q, $date) => $q->whereDate('created_at', '<=', $date))
            ->when($filters['payment_method'] ?? null, fn ($q, $paymentMethod) => $q->where('payment_method', $paymentMethod));
    }

    /**
     * @return array{totalOrderStats: int, total: int, pending: int, settlement: int, cooked: int, served: int, cancel: int}
     */
    public function getOrderStats(Builder $filteredQuery): array
    {
        $counts = (clone $filteredQuery)
            ->selectRaw('status, COUNT(*) as aggregate')
            ->groupBy('status')
            ->pluck('aggregate', 'status');

        $pending = (int) ($counts[OrderStatus::PENDING->value] ?? 0);
        $settlement = (int) ($counts[OrderStatus::SETTLEMENT->value] ?? 0);
        $cooked = (int) ($counts[OrderStatus::COOKED->value] ?? 0);
        $served = (int) ($counts[OrderStatus::SERVED->value] ?? 0);
        $cancel = (int) ($counts[OrderStatus::CANCEL->value] ?? 0) + (int) ($counts[OrderStatus::EXPIRE->value] ?? 0);

        return [
            'totalOrderStats' => Order::count(),
            'total' => $pending + $settlement + $cooked + $served + $cancel,
            'pending' => $pending,
            'settlement' => $settlement,
            'cooked' => $cooked,
            'served' => $served,
            'cancel' => $cancel,
        ];
    }

    /**
     * @return array{order: Order, paymentCheckout: PaymentCheckoutResult|null, snapToken: string|null}
     */
    public function createOfflineOrder(array $data, int $userId): array
    {
        $taxSettings = $this->settings->getTaxAndOrderSettings();
        $paymentSettings = $this->settings->getPaymentSettingsPublic();
        $taxRate = (float) $taxSettings['tax_rate_decimal'];
        $isCash = $data['paymentMethod'] === 'cash';

        if ($isCash && ! $paymentSettings['cash_enabled']) {
            throw ValidationException::withMessages([
                'paymentMethod' => 'Cash payment is currently disabled in App Settings.',
            ]);
        }

        if (! $isCash && ! $paymentSettings['non_cash_enabled']) {
            throw ValidationException::withMessages([
                'paymentMethod' => 'Non-cash payment is currently disabled in App Settings.',
            ]);
        }

        $activeProvider = $isCash ? 'cash' : $this->paymentGateway->getDefaultDriver();

        if (! $isCash && ! (bool) ($this->paymentGateway->getClientConfig($activeProvider)['configured'] ?? false)) {
            throw ValidationException::withMessages([
                'paymentMethod' => 'The selected payment provider is not configured. Please contact the store.',
            ]);
        }

        $reservedLines = [];

        $order = DB::transaction(function () use ($data, $userId, $taxRate, $taxSettings, $isCash, $activeProvider, &$reservedLines) {
            $cashShiftId = $isCash ? $this->cashDrawer->requireOpenShiftId() : null;
            $reservedLines = $this->catalog->reserveAndDeductStock($data['cart']);
            $subtotal = 0;
            $preparedItems = [];

            foreach ($reservedLines as $line) {
                $itemSubtotal = $line->price * $line->quantity;
                $itemTax = $itemSubtotal * $taxRate;
                $subtotal += $itemSubtotal;

                $preparedItems[] = [
                    'item_id' => $line->itemId,
                    'quantity' => $line->quantity,
                    'price' => $line->price,
                    'tax' => $itemTax,
                    'total_price' => $itemSubtotal + $itemTax,
                ];
            }

            $couponCode = trim((string) ($data['couponCode'] ?? ''));
            $reservedCoupon = $couponCode !== ''
                ? $this->discounts->reserveCoupon($couponCode, $subtotal, 'cashier')
                : null;

            $discount = $reservedCoupon?->discountAmount ?? 0.0;
            $taxableSubtotal = max(0.0, $subtotal - $discount);
            $tax = round($taxableSubtotal * $taxRate, 2);
            $grandTotal = round($taxableSubtotal + $tax, 2);

            if (! $isCash && $grandTotal < 1) {
                throw ValidationException::withMessages([
                    'paymentMethod' => 'Online payment requires a total of at least Rp 1. Use cash payment or remove the coupon.',
                ]);
            }

            $paymentAmount = (float) ($data['paymentAmount'] ?? 0);

            if ($isCash && $paymentAmount < $grandTotal) {
                throw ValidationException::withMessages([
                    'paymentAmount' => 'Payment amount must be at least equal to grand total.',
                ]);
            }

            if (! $isCash && $paymentAmount < $grandTotal) {
                $paymentAmount = $grandTotal;
            }

            $changeAmount = $isCash ? $paymentAmount - $grandTotal : 0;

            $order = Order::create([
                'order_code' => $this->generateOrderCode($taxSettings['order_prefix']),
                'customer_name' => $data['customerName'],
                'user_id' => $userId,
                'cash_shift_id' => $cashShiftId,
                'subtotal' => $subtotal,
                'tax_rate' => $taxRate,
                'tax' => $tax,
                'grand_total' => $grandTotal,
                'status' => $isCash ? OrderStatus::SETTLEMENT : OrderStatus::PENDING,
                'paid_at' => $isCash ? now() : null,
                'table_number' => (int) ($data['tableNumber'] ?? 0),
                'payment_method' => $data['paymentMethod'],
                'payment_provider' => $activeProvider,
                'payment_amount' => $paymentAmount,
                'change_amount' => $changeAmount,
                'note' => $data['note'] ?? null,
                'discount' => $discount,
                'coupon_code' => $reservedCoupon?->code,
            ]);

            $order->orderItems()->createMany($preparedItems);

            if ($isCash && $cashShiftId !== null) {
                $this->cashDrawer->recordCashSale(
                    $cashShiftId,
                    (int) $order->getKey(),
                    $grandTotal,
                    $userId,
                );
            }

            if ($reservedCoupon !== null) {
                $this->discounts->recordRedemption(
                    $reservedCoupon,
                    (int) $order->getKey(),
                    $order->order_code,
                    $subtotal,
                    'cashier',
                    confirmImmediately: $isCash,
                );
            }

            return $order->load('orderItems', 'user');
        });

        $paymentCheckout = null;

        if (! $isCash) {
            try {
                $paymentCheckout = $this->paymentGateway->createPayment(
                    $this->buildPaymentOrderData($order, $reservedLines),
                    $activeProvider,
                );

                $order->update([
                    'payment_provider' => $paymentCheckout->provider,
                    'payment_reference' => $paymentCheckout->externalReference,
                    'payment_payload' => $paymentCheckout->toArray(),
                    'snap_token' => $paymentCheckout->snapToken,
                ]);
            } catch (\Throwable $e) {
                Log::error('Failed to initialize payment session: '.$e->getMessage(), [
                    'provider' => $activeProvider,
                    'order_code' => $order->order_code,
                ]);
                $this->cancelOrder($order, dispatchEvents: false);

                throw new \RuntimeException('Failed to initialize payment session.', previous: $e);
            }
        }

        $this->dispatchOrderPlacedEvents($order, 'cashier');

        return [
            'order' => $order,
            'paymentCheckout' => $paymentCheckout,
            'snapToken' => $paymentCheckout?->snapToken,
        ];
    }

    /**
     * Create a storefront or QR self-order. Persist optional channel data in the same transaction.
     * Always initializes as PENDING so guests can never self-settle orders.
     *
     * @param  (Closure(Order): void)|null  $recordPurchase
     * @return array{order: Order, paymentCheckout: PaymentCheckoutResult|null, snapToken: string|null}
     */
    public function createPublicOrder(array $data, int $tableNumber, int $operatorUserId, ?Closure $recordPurchase = null): array
    {
        $taxSettings = $this->settings->getTaxAndOrderSettings();
        $paymentSettings = $this->settings->getPaymentSettingsPublic();
        $taxRate = (float) $taxSettings['tax_rate_decimal'];
        $paymentMethod = $data['paymentMethod'];
        $isTransfer = $paymentMethod === 'transfer';

        if (! $isTransfer && ! $paymentSettings['cash_enabled']) {
            throw ValidationException::withMessages([
                'paymentMethod' => 'Cash payment is currently disabled in App Settings.',
            ]);
        }

        if ($isTransfer && ! $paymentSettings['non_cash_enabled']) {
            throw ValidationException::withMessages([
                'paymentMethod' => 'Non-cash payment is currently disabled in App Settings.',
            ]);
        }

        $activeProvider = $isTransfer ? $this->paymentGateway->getDefaultDriver() : 'cash';

        if ($isTransfer && ! (bool) ($this->paymentGateway->getClientConfig($activeProvider)['configured'] ?? false)) {
            throw ValidationException::withMessages([
                'paymentMethod' => 'The selected payment provider is not configured. Please contact the store.',
            ]);
        }

        $reservedLines = [];

        $order = DB::transaction(function () use ($data, $tableNumber, $operatorUserId, $taxRate, $taxSettings, $paymentMethod, $isTransfer, $activeProvider, $recordPurchase, &$reservedLines) {
            $reservedLines = $this->catalog->reserveAndDeductStock($data['cart']);
            $subtotal = 0;
            $preparedItems = [];

            foreach ($reservedLines as $line) {
                $itemSubtotal = $line->price * $line->quantity;
                $itemTax = $itemSubtotal * $taxRate;
                $subtotal += $itemSubtotal;

                $preparedItems[] = [
                    'item_id' => $line->itemId,
                    'quantity' => $line->quantity,
                    'price' => $line->price,
                    'tax' => $itemTax,
                    'total_price' => $itemSubtotal + $itemTax,
                ];
            }

            $couponCode = trim((string) ($data['couponCode'] ?? ''));
            $reservedCoupon = $couponCode !== ''
                ? $this->discounts->reserveCoupon($couponCode, $subtotal, 'online_ordering')
                : null;

            $discount = $reservedCoupon?->discountAmount ?? 0.0;
            $taxableSubtotal = max(0.0, $subtotal - $discount);
            $tax = round($taxableSubtotal * $taxRate, 2);
            $grandTotal = round($taxableSubtotal + $tax, 2);

            if ($isTransfer && $grandTotal < 1) {
                throw ValidationException::withMessages([
                    'paymentMethod' => 'Online payment requires a total of at least Rp 1. Use cash payment or remove the coupon.',
                ]);
            }

            $order = Order::create([
                'order_code' => $this->generateOrderCode($taxSettings['order_prefix']),
                'customer_name' => $data['customerName'],
                'user_id' => $operatorUserId,
                'subtotal' => $subtotal,
                'tax_rate' => $taxRate,
                'tax' => $tax,
                'grand_total' => $grandTotal,
                'status' => OrderStatus::PENDING,
                'table_number' => $tableNumber,
                'payment_method' => $paymentMethod,
                'payment_provider' => $activeProvider,
                'payment_amount' => $grandTotal,
                'change_amount' => 0,
                'note' => $data['note'] ?? null,
                'discount' => $discount,
                'coupon_code' => $reservedCoupon?->code,
            ]);

            $order->orderItems()->createMany($preparedItems);

            if ($reservedCoupon !== null) {
                $this->discounts->recordRedemption(
                    $reservedCoupon,
                    (int) $order->getKey(),
                    $order->order_code,
                    $subtotal,
                    'online_ordering',
                    confirmImmediately: false,
                );
            }

            $recordPurchase?->__invoke($order);

            return $order->load('orderItems', 'user');
        });

        $paymentCheckout = null;

        if ($isTransfer) {
            try {
                $paymentCheckout = $this->paymentGateway->createPayment(
                    $this->buildPaymentOrderData($order, $reservedLines),
                    $activeProvider,
                );

                $order->update([
                    'payment_provider' => $paymentCheckout->provider,
                    'payment_reference' => $paymentCheckout->externalReference,
                    'payment_payload' => $paymentCheckout->toArray(),
                    'snap_token' => $paymentCheckout->snapToken,
                ]);
            } catch (\Throwable $e) {
                Log::error('Failed to initialize public payment session: '.$e->getMessage(), [
                    'provider' => $activeProvider,
                    'order_code' => $order->order_code,
                ]);
                $this->cancelOrder($order, dispatchEvents: false);

                throw new \RuntimeException('Failed to initialize payment session.', previous: $e);
            }
        }

        $this->dispatchOrderPlacedEvents($order, 'public');

        return [
            'order' => $order,
            'paymentCheckout' => $paymentCheckout,
            'snapToken' => $paymentCheckout?->snapToken,
        ];
    }

    public function updateStatus(Order $order, User $user): bool
    {
        return DB::transaction(function () use ($order, $user): bool {
            $lockedOrder = Order::query()->lockForUpdate()->find($order->getKey());

            if (! $lockedOrder) {
                return false;
            }

            $kitchenEnabled = $this->modules->isEnabled('kitchen_workflow');

            $nextStatus = match (true) {
                $user->hasRole(['super_admin', 'admin']) => match ($lockedOrder->status) {
                    OrderStatus::PENDING => OrderStatus::SETTLEMENT,
                    OrderStatus::SETTLEMENT => $kitchenEnabled ? OrderStatus::COOKED : OrderStatus::SERVED,
                    OrderStatus::COOKED => OrderStatus::SERVED,
                    default => null,
                },
                $user->hasRole('cashier') => match ($lockedOrder->status) {
                    OrderStatus::PENDING => OrderStatus::SETTLEMENT,
                    OrderStatus::SETTLEMENT => $kitchenEnabled ? null : OrderStatus::SERVED,
                    OrderStatus::COOKED => OrderStatus::SERVED,
                    default => null,
                },
                $user->hasRole('chef') => $kitchenEnabled
                    ? match ($lockedOrder->status) {
                        OrderStatus::SETTLEMENT => OrderStatus::COOKED,
                        default => null,
                    }
                : null,
                default => null,
            };

            if (! $nextStatus) {
                return false;
            }

            $previousStatus = $lockedOrder->status;
            $cashShiftId = null;

            if (
                $previousStatus === OrderStatus::PENDING
                && $nextStatus === OrderStatus::SETTLEMENT
                && $lockedOrder->payment_method === 'cash'
            ) {
                $cashShiftId = $this->cashDrawer->requireOpenShiftId();
                $lockedOrder->cash_shift_id = $cashShiftId;
            }

            if ($previousStatus === OrderStatus::PENDING && $nextStatus === OrderStatus::SETTLEMENT) {
                $lockedOrder->paid_at = now();
            }

            $lockedOrder->status = $nextStatus;

            if (! $lockedOrder->save()) {
                return false;
            }

            if ($cashShiftId !== null) {
                $this->cashDrawer->recordCashSale(
                    $cashShiftId,
                    (int) $lockedOrder->getKey(),
                    (float) $lockedOrder->grand_total,
                    (int) $user->getKey(),
                );
            }

            $this->dispatchStatusTransitionEvents($lockedOrder, $previousStatus, $nextStatus);

            return true;
        });
    }

    public function cancelOrder(Order $order, bool $dispatchEvents = true): bool
    {
        if ($order->status !== OrderStatus::PENDING) {
            return false;
        }

        try {
            DB::transaction(function () use ($order, $dispatchEvents) {
                $lockedOrder = Order::lockForUpdate()->findOrFail($order->id);

                if ($lockedOrder->status !== OrderStatus::PENDING) {
                    return;
                }

                $this->restoreStock($lockedOrder);
                $this->discounts->releaseCouponForOrder((int) $lockedOrder->getKey());
                $lockedOrder->update(['status' => OrderStatus::CANCEL]);

                if ($dispatchEvents) {
                    $this->dispatchStatusTransitionEvents($lockedOrder, OrderStatus::PENDING, OrderStatus::CANCEL);
                }
            });

            $order->refresh();

            return $order->status === OrderStatus::CANCEL;
        } catch (\Throwable $e) {
            Log::error('Failed to cancel order: '.$e->getMessage(), ['order_id' => $order->id]);

            return false;
        }
    }

    public function expirePendingOrder(int $orderId): bool
    {
        $expired = false;

        DB::transaction(function () use ($orderId, &$expired): void {
            $order = Order::lockForUpdate()->find($orderId);

            if (! $order || $order->status !== OrderStatus::PENDING) {
                return;
            }

            $this->restoreStock($order);
            $this->discounts->releaseCouponForOrder((int) $order->getKey());
            $order->update(['status' => OrderStatus::EXPIRE]);
            $this->dispatchStatusTransitionEvents($order, OrderStatus::PENDING, OrderStatus::EXPIRE);
            $expired = true;
        });

        return $expired;
    }

    /**
     * @return array{status: int, message: string}
     */
    public function handlePaymentWebhook(NormalizedPaymentWebhook $event): array
    {
        Log::info('Payment Webhook Received', [
            'provider' => $event->provider,
            'order_code' => $event->orderCode,
            'status' => $event->status->value,
            'raw_status' => $event->rawStatus,
        ]);

        return DB::transaction(function () use ($event) {
            $order = Order::where('order_code', $event->orderCode)->lockForUpdate()->first();

            if (! $order) {
                Log::warning("Payment Webhook: Order {$event->orderCode} not found.", [
                    'provider' => $event->provider,
                ]);

                return ['status' => 404, 'message' => 'Order not found'];
            }

            if ($order->status->isPaid()) {
                return ['status' => 200, 'message' => 'Already settled'];
            }

            if ($order->status->isCancelled()) {
                return ['status' => 200, 'message' => 'Already cancelled'];
            }

            $referenceUpdates = [
                'payment_provider' => $event->provider,
            ];

            if ($event->externalReference !== null) {
                $referenceUpdates['payment_reference'] = $event->externalReference;

                if ($event->provider === 'midtrans') {
                    $referenceUpdates['midtrans_transaction_id'] = $event->externalReference;
                }
            }

            $previousStatus = $order->status;

            switch ($event->status) {
                case NormalizedWebhookStatus::PAID:
                    $order->update([
                        ...$referenceUpdates,
                        'status' => OrderStatus::SETTLEMENT,
                        'paid_at' => now(),
                    ]);
                    $this->dispatchStatusTransitionEvents($order, $previousStatus, OrderStatus::SETTLEMENT);
                    break;

                case NormalizedWebhookStatus::PENDING:
                    $order->update([
                        ...$referenceUpdates,
                        'status' => OrderStatus::PENDING,
                    ]);
                    break;

                case NormalizedWebhookStatus::CANCELLED:
                    $this->restoreStock($order);
                    $this->discounts->releaseCouponForOrder((int) $order->getKey());
                    $order->update([
                        ...$referenceUpdates,
                        'status' => OrderStatus::CANCEL,
                    ]);
                    $this->dispatchStatusTransitionEvents($order, $previousStatus, OrderStatus::CANCEL);
                    break;

                case NormalizedWebhookStatus::EXPIRED:
                    $this->restoreStock($order);
                    $this->discounts->releaseCouponForOrder((int) $order->getKey());
                    $order->update([
                        ...$referenceUpdates,
                        'status' => OrderStatus::EXPIRE,
                    ]);
                    $this->dispatchStatusTransitionEvents($order, $previousStatus, OrderStatus::EXPIRE);
                    break;

                case NormalizedWebhookStatus::IGNORED:
                    Log::info('Payment Webhook: Ignored status', [
                        'provider' => $event->provider,
                        'order_code' => $event->orderCode,
                        'raw_status' => $event->rawStatus,
                    ]);
                    break;
            }

            return ['status' => 200, 'message' => 'Webhook processed'];
        });
    }

    public function restoreStock(Order $order): void
    {
        $order->loadMissing('orderItems');

        $lines = $order->orderItems
            ->map(static fn ($orderItem): array => [
                'id' => (int) $orderItem->item_id,
                'quantity' => (int) $orderItem->quantity,
            ])
            ->values()
            ->all();

        if ($lines !== []) {
            $this->catalog->restoreStock($lines);
        }
    }

    /**
     * @return array<string, mixed>
     */
    public function formatReceiptPayload(
        Order $order,
        ?PaymentCheckoutResult $paymentCheckout = null,
        ?string $message = null,
    ): array {
        $order->loadMissing(['user', 'orderItems']);
        $itemIds = $order->orderItems
            ->pluck('item_id')
            ->map(static fn ($id): int => (int) $id)
            ->unique()
            ->values()
            ->all();
        $catalogItems = $this->catalog->findItemsByIdsIncludingTrashed($itemIds);

        $store = $this->settings->getStoreSettings();
        $taxSettings = $this->settings->getTaxAndOrderSettings();

        $payload = [
            'orderCode' => $order->order_code,
            'grandTotal' => (float) $order->grand_total,
            'subtotal' => (float) $order->subtotal,
            'taxRate' => (float) ($order->tax_rate ?? self::TAX_RATE),
            'taxLabel' => $taxSettings['tax_label'],
            'tax' => (float) $order->tax,
            'discount' => (float) $order->discount,
            'couponCode' => $order->coupon_code,
            'customerName' => $order->customer_name,
            'cashierName' => $order->user->name ?? 'System',
            'tableNumber' => $order->table_number,
            'paymentMethod' => $order->payment_method,
            'paymentProvider' => $order->payment_provider,
            'paymentAmount' => (float) $order->payment_amount,
            'changeAmount' => (float) $order->change_amount,
            'note' => $order->note,
            'createdAt' => $order->created_at->toISOString(),
            'storeName' => $store['name'],
            'storeAddress' => $store['address'],
            'storePhone' => $store['phone'],
            'receiptFooter' => $store['receipt_footer'],
            'showCashier' => $store['show_cashier_on_receipt'],
            'showTable' => $store['show_table_on_receipt'],
            'items' => $order->orderItems->map(static fn ($oi): array => [
                'name' => $catalogItems[(int) $oi->item_id]->name ?? 'Unknown',
                'quantity' => $oi->quantity,
                'price' => (float) $oi->price,
                'total' => (float) $oi->total_price,
            ])->toArray(),
        ];

        $checkoutArray = $paymentCheckout?->toArray() ?? $order->payment_payload;

        if ($checkoutArray !== null) {
            $payload['paymentCheckout'] = $checkoutArray;
        }

        $snapToken = $paymentCheckout?->snapToken ?? $order->snap_token;

        if ($snapToken !== null) {
            $payload['snapToken'] = $snapToken;
        }

        if ($message !== null) {
            $payload['message'] = $message;
        }

        return $payload;
    }

    /**
     * @param  list<ReservedItemLineData>  $reservedLines
     */
    private function buildPaymentOrderData(Order $order, array $reservedLines): PaymentOrderData
    {
        return new PaymentOrderData(
            orderCode: $order->order_code,
            grandTotal: (float) $order->grand_total,
            tax: (float) $order->tax,
            taxRate: (float) ($order->tax_rate ?? self::TAX_RATE),
            customerName: $order->customer_name ?: ($order->user->name ?? 'Customer'),
            customerEmail: $order->user->email ?? 'cashier@example.com',
            items: array_map(
                static fn ($line): PaymentOrderItemData => new PaymentOrderItemData(
                    itemId: $line->itemId,
                    name: $line->name,
                    price: (int) $line->price,
                    quantity: $line->quantity,
                ),
                $reservedLines,
            ),
            discount: (float) $order->discount,
            couponCode: $order->coupon_code,
        );
    }

    private function generateOrderCode(string $prefix = 'TRX'): string
    {
        $cleanPrefix = preg_replace('/[^A-Z0-9]/', '', strtoupper($prefix)) ?: 'TRX';

        do {
            $code = $cleanPrefix.'-'.now()->format('Ymd').'-'.strtoupper(Str::random(6));
        } while (Order::where('order_code', $code)->exists());

        return $code;
    }

    private function dispatchOrderPlacedEvents(Order $order, string $source): void
    {
        $orderId = (int) $order->getKey();
        $orderCode = $order->order_code;
        $status = $order->status;
        $paymentMethod = $order->payment_method;
        $grandTotal = (float) $order->grand_total;
        $paymentProvider = $order->payment_provider;

        DB::afterCommit(static function () use ($orderId, $orderCode, $status, $paymentMethod, $grandTotal, $paymentProvider, $source): void {
            OrderPlaced::dispatch($orderId, $orderCode, $status, $paymentMethod, $grandTotal, $source);

            if ($status === OrderStatus::SETTLEMENT) {
                OrderPaid::dispatch($orderId, $orderCode, $grandTotal, $paymentMethod, $paymentProvider);
            }
        });
    }

    private function dispatchStatusTransitionEvents(Order $order, OrderStatus $previousStatus, OrderStatus $currentStatus): void
    {
        $orderId = (int) $order->getKey();
        $orderCode = $order->order_code;
        $grandTotal = (float) $order->grand_total;
        $paymentMethod = $order->payment_method;
        $paymentProvider = $order->payment_provider;

        DB::afterCommit(static function () use ($orderId, $orderCode, $previousStatus, $currentStatus, $grandTotal, $paymentMethod, $paymentProvider): void {
            OrderStatusChanged::dispatch($orderId, $orderCode, $previousStatus, $currentStatus);

            if ($currentStatus === OrderStatus::SETTLEMENT) {
                OrderPaid::dispatch($orderId, $orderCode, $grandTotal, $paymentMethod, $paymentProvider);
            }
        });
    }
}
