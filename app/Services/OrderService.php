<?php

namespace App\Services;

use App\Enums\OrderStatus;
use App\Models\Item;
use App\Models\Order;
use App\Models\User;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;

class OrderService
{
    public const TAX_RATE = 0.10;

    public function __construct(
        private readonly MidtransService $midtransService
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
     * @return array{order: Order, snapToken: string|null}
     */
    public function createOfflineOrder(array $data, int $userId): array
    {
        $order = DB::transaction(function () use ($data, $userId) {
            $subtotal = 0;
            $preparedItems = [];

            foreach ($data['cart'] as $cartItem) {
                // lockForUpdate prevents concurrent orders from overselling the same stock.
                $item = Item::where('is_active', true)->lockForUpdate()->findOrFail($cartItem['id']);

                if ($item->stock < $cartItem['quantity']) {
                    throw ValidationException::withMessages([
                        'message' => "Insufficient stock for {$item->name}. Remaining: {$item->stock}",
                    ]);
                }

                $itemSubtotal = (float) $item->price * $cartItem['quantity'];
                $itemTax = $itemSubtotal * self::TAX_RATE;
                $subtotal += $itemSubtotal;

                $preparedItems[] = [
                    'item_id' => $item->id,
                    'quantity' => $cartItem['quantity'],
                    'price' => $item->price,
                    'tax' => $itemTax,
                    'total_price' => $itemSubtotal + $itemTax,
                ];

                $item->decrement('stock', $cartItem['quantity']);
            }

            $tax = $subtotal * self::TAX_RATE;
            $grandTotal = $subtotal + $tax;
            $isCash = $data['paymentMethod'] === 'cash';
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
                'order_code' => $this->generateOrderCode(),
                'customer_name' => $data['customerName'],
                'user_id' => $userId,
                'subtotal' => $subtotal,
                'tax' => $tax,
                'grand_total' => $grandTotal,
                'status' => $isCash ? OrderStatus::SETTLEMENT : OrderStatus::PENDING,
                'table_number' => $data['tableNumber'],
                'payment_method' => $data['paymentMethod'],
                'payment_amount' => $paymentAmount,
                'change_amount' => $changeAmount,
                'note' => $data['note'] ?? null,
                'discount' => 0,
            ]);

            $order->orderItems()->createMany($preparedItems);

            return $order->load('orderItems.item', 'user');
        });

        $snapToken = null;

        if ($data['paymentMethod'] === 'transfer') {
            try {
                $snapToken = $this->midtransService->createSnapToken($order);
                $order->update(['snap_token' => $snapToken]);
            } catch (\Throwable $e) {
                Log::error('Failed to generate Midtrans Snap token: '.$e->getMessage(), [
                    'order_code' => $order->order_code,
                ]);
                $this->cancelOrder($order);

                throw new \RuntimeException('Failed to initialize Midtrans payment session.', previous: $e);
            }
        }

        return [
            'order' => $order,
            'snapToken' => $snapToken,
        ];
    }

    public function updateStatus(Order $order, User $user): bool
    {
        $nextStatus = match (true) {
            $user->hasRole(['super_admin', 'admin']) => match ($order->status) {
                OrderStatus::PENDING => OrderStatus::SETTLEMENT,
                OrderStatus::SETTLEMENT => OrderStatus::COOKED,
                OrderStatus::COOKED => OrderStatus::SERVED,
                default => null,
            },
            $user->hasRole('cashier') => match ($order->status) {
                OrderStatus::PENDING => OrderStatus::SETTLEMENT,
                OrderStatus::COOKED => OrderStatus::SERVED,
                default => null,
            },
            $user->hasRole('chef') => match ($order->status) {
                OrderStatus::SETTLEMENT => OrderStatus::COOKED,
                default => null,
            },
            default => null,
        };

        if (! $nextStatus) {
            return false;
        }

        $order->status = $nextStatus;

        return $order->save();
    }

    public function cancelOrder(Order $order): bool
    {
        if ($order->status !== OrderStatus::PENDING) {
            return false;
        }

        try {
            DB::transaction(function () use ($order) {
                $lockedOrder = Order::lockForUpdate()->findOrFail($order->id);

                if ($lockedOrder->status !== OrderStatus::PENDING) {
                    return;
                }

                $this->restoreStock($lockedOrder);
                $lockedOrder->update(['status' => OrderStatus::CANCEL]);
            });

            $order->refresh();

            return $order->status === OrderStatus::CANCEL;
        } catch (\Throwable $e) {
            Log::error('Failed to cancel order: '.$e->getMessage(), ['order_id' => $order->id]);

            return false;
        }
    }

    /**
     * @return array{status: int, message: string}
     */
    public function handleMidtransWebhook(object $notification): array
    {
        $orderId = $notification->order_id;
        $transactionStatus = $notification->transaction_status;
        $fraudStatus = $notification->fraud_status ?? null;
        $transactionId = $notification->transaction_id ?? null;

        Log::info('Midtrans Webhook Received', [
            'order_id' => $orderId,
            'status' => $transactionStatus,
            'fraud' => $fraudStatus,
        ]);

        return DB::transaction(function () use ($orderId, $transactionStatus, $fraudStatus, $transactionId) {
            $order = Order::where('order_code', $orderId)->lockForUpdate()->first();

            if (! $order) {
                Log::warning("Midtrans Webhook: Order {$orderId} not found.");

                return ['status' => 404, 'message' => 'Order not found'];
            }

            if ($order->status->isPaid()) {
                return ['status' => 200, 'message' => 'Already settled'];
            }

            if ($order->status->isCancelled()) {
                return ['status' => 200, 'message' => 'Already cancelled'];
            }

            switch ($transactionStatus) {
                case 'capture':
                    if ($fraudStatus === 'accept') {
                        $order->update([
                            'status' => OrderStatus::SETTLEMENT,
                            'midtrans_transaction_id' => $transactionId,
                        ]);
                    } else {
                        Log::warning("Midtrans Capture with fraud status: {$fraudStatus}");
                    }
                    break;

                case 'settlement':
                    $order->update([
                        'status' => OrderStatus::SETTLEMENT,
                        'midtrans_transaction_id' => $transactionId,
                    ]);
                    break;

                case 'pending':
                    $order->update([
                        'status' => OrderStatus::PENDING,
                        'midtrans_transaction_id' => $transactionId,
                    ]);
                    break;

                case 'deny':
                case 'cancel':
                    $this->restoreStock($order);
                    $order->update([
                        'status' => OrderStatus::CANCEL,
                        'midtrans_transaction_id' => $transactionId,
                    ]);
                    break;

                case 'expire':
                    $this->restoreStock($order);
                    $order->update([
                        'status' => OrderStatus::EXPIRE,
                        'midtrans_transaction_id' => $transactionId,
                    ]);
                    break;

                default:
                    Log::info("Midtrans: Unhandled status '{$transactionStatus}' for {$orderId}");
                    break;
            }

            return ['status' => 200, 'message' => 'Webhook processed'];
        });
    }

    public function restoreStock(Order $order): void
    {
        $order->load('orderItems');

        foreach ($order->orderItems as $orderItem) {
            $item = Item::lockForUpdate()->find($orderItem->item_id);

            if ($item) {
                $item->increment('stock', $orderItem->quantity);
            }
        }
    }

    /**
     * @return array<string, mixed>
     */
    public function formatReceiptPayload(Order $order, ?string $snapToken = null, ?string $message = null): array
    {
        $order->loadMissing(['user', 'orderItems.item']);

        $payload = [
            'orderCode' => $order->order_code,
            'grandTotal' => (float) $order->grand_total,
            'subtotal' => (float) $order->subtotal,
            'tax' => (float) $order->tax,
            'discount' => (float) $order->discount,
            'customerName' => $order->customer_name,
            'cashierName' => $order->user->name ?? 'System',
            'tableNumber' => $order->table_number,
            'paymentMethod' => $order->payment_method,
            'paymentAmount' => (float) $order->payment_amount,
            'changeAmount' => (float) $order->change_amount,
            'note' => $order->note,
            'createdAt' => $order->created_at->toISOString(),
            'items' => $order->orderItems->map(fn ($oi) => [
                'name' => $oi->item->name ?? 'Unknown',
                'quantity' => $oi->quantity,
                'price' => (float) $oi->price,
                'total' => (float) $oi->total_price,
            ])->toArray(),
        ];

        if ($snapToken !== null) {
            $payload['snapToken'] = $snapToken;
        }

        if ($message !== null) {
            $payload['message'] = $message;
        }

        return $payload;
    }

    private function generateOrderCode(): string
    {
        do {
            $code = 'TRX-'.now()->format('Ymd').'-'.strtoupper(Str::random(6));
        } while (Order::where('order_code', $code)->exists());

        return $code;
    }
}
