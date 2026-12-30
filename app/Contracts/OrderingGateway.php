<?php

namespace App\Contracts;

use App\DTOs\Ordering\OrderDetailData;
use App\DTOs\Ordering\OrderSummaryData;
use App\DTOs\Ordering\PublicOrderRequestData;
use App\DTOs\Payment\NormalizedPaymentWebhook;
use Closure;

interface OrderingGateway
{
    /**
     * @param  (Closure(int): void)|null  $afterOrderCreatedInTransaction
     */
    public function placePublicOrder(
        PublicOrderRequestData $request,
        ?Closure $afterOrderCreatedInTransaction = null,
    ): OrderDetailData;

    /**
     * @param  list<int>  $orderIds
     * @return list<OrderSummaryData>
     */
    public function findOrdersByIds(array $orderIds): array;

    public function findOrderDetail(int $orderId): ?OrderDetailData;

    /**
     * @return array<string, mixed>|null
     */
    public function getPublicPaymentClientConfig(string $provider): ?array;

    /**
     * @return array{status: int, message: string}
     */
    public function handlePaymentWebhook(NormalizedPaymentWebhook $event): array;
}
