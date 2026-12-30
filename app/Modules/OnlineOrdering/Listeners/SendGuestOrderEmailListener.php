<?php

namespace App\Modules\OnlineOrdering\Listeners;

use App\Enums\OrderStatus;
use App\Events\OrderPaid;
use App\Events\OrderPlaced;
use App\Events\OrderStatusChanged;
use App\Modules\OnlineOrdering\Services\OrderEmails;

class SendGuestOrderEmailListener
{
    public function __construct(
        private readonly OrderEmails $emails,
    ) {}

    public function handleOrderPlaced(OrderPlaced $event): void
    {
        $this->emails->queueForOrder($event->orderId, OrderStatus::PENDING);
    }

    public function handleOrderPaid(OrderPaid $event): void
    {
        $this->emails->queueForOrder($event->orderId, OrderStatus::SETTLEMENT);
    }

    public function handleOrderStatusChanged(OrderStatusChanged $event): void
    {
        if (in_array($event->currentStatus, [OrderStatus::PENDING, OrderStatus::SETTLEMENT], true)) {
            return;
        }

        $this->emails->queueForOrder($event->orderId, $event->currentStatus);
    }
}
