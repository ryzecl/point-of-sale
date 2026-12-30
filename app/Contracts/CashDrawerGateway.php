<?php

namespace App\Contracts;

interface CashDrawerGateway
{
    public function requireOpenShiftId(): int;

    public function recordCashSale(int $shiftId, int $orderId, float $amount, int $userId): void;
}
