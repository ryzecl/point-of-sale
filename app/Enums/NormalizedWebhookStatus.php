<?php

namespace App\Enums;

enum NormalizedWebhookStatus: string
{
    case PAID = 'paid';
    case PENDING = 'pending';
    case CANCELLED = 'cancelled';
    case EXPIRED = 'expired';
    case IGNORED = 'ignored';
}
