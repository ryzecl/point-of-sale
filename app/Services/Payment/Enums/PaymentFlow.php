<?php

namespace App\Services\Payment\Enums;

enum PaymentFlow: string
{
    case SNAP_POPUP = 'snap_popup';
    case REDIRECT_URL = 'redirect_url';
    case QR_DISPLAY = 'qr_display';
    case MANUAL_CONFIRM = 'manual_confirm';
}
