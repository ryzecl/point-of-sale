<?php

namespace App\Enums;

enum OrderStatus: string
{
    case PENDING = 'pending';
    case SETTLEMENT = 'settlement';
    case CANCEL = 'cancel';
    case EXPIRE = 'expire';
    case COOKED = 'cooked';
    case SERVED = 'served';

    /**
     * @return list<self>
     */
    public static function paidStatuses(): array
    {
        return [
            self::SETTLEMENT,
            self::COOKED,
            self::SERVED,
        ];
    }

    /**
     * @return list<self>
     */
    public static function cancelledStatuses(): array
    {
        return [
            self::CANCEL,
            self::EXPIRE,
        ];
    }

    public function isPaid(): bool
    {
        return in_array($this, self::paidStatuses(), true);
    }

    public function isCancelled(): bool
    {
        return in_array($this, self::cancelledStatuses(), true);
    }
}
