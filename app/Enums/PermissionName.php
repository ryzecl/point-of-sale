<?php

namespace App\Enums;

enum PermissionName: string
{
    // Dashboard
    case DASHBOARD_VIEW = 'dashboard.view';

    // User Module
    case USER_VIEW = 'user.view';
    case USER_CREATE = 'user.create';
    case USER_UPDATE = 'user.update';
    case USER_DELETE = 'user.delete';

    // POS Module
    case POS_ACCESS = 'pos.access';

    // Order Module
    case ORDER_ACCESS = 'order.access';
    case CASH_SHIFT_VIEW = 'cash.shift.view';
    case CASH_SHIFT_OPEN = 'cash.shift.open';
    case CASH_SHIFT_CLOSE = 'cash.shift.close';
    case CASH_MOVEMENT_MANAGE = 'cash.movement.manage';

    // Menu/Item Module
    case ITEM_VIEW = 'item.view';
    case ITEM_CREATE = 'item.create';
    case ITEM_UPDATE = 'item.update';
    case ITEM_DELETE = 'item.delete';

    // Category Module
    case CATEGORY_VIEW = 'category.view';
    case CATEGORY_CREATE = 'category.create';
    case CATEGORY_UPDATE = 'category.update';
    case CATEGORY_DELETE = 'category.delete';

    // Role Module
    case ROLE_VIEW = 'role.view';
    case ROLE_CREATE = 'role.create';
    case ROLE_UPDATE = 'role.update';
    case ROLE_DELETE = 'role.delete';

    // Report Module
    case REPORT_VIEW = 'report.view';

    // Discount Module
    case DISCOUNT_MANAGE = 'discount.manage';

    // Settings Module
    case SETTING_STORE_MANAGE = 'setting.store.manage';
    case SETTING_PAYMENT_MANAGE = 'setting.payment.manage';
    case SETTING_MODULES_MANAGE = 'setting.modules.manage';
}
