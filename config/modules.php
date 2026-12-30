<?php

use App\Modules\AccessControl\Providers\AccessControlServiceProvider;
use App\Modules\Catalog\Providers\CatalogServiceProvider;
use App\Modules\CashManagement\Providers\CashManagementServiceProvider;
use App\Modules\Discounts\Providers\DiscountsServiceProvider;
use App\Modules\OnlineOrdering\Providers\OnlineOrderingServiceProvider;
use App\Modules\Order\Providers\OrderServiceProvider;
use App\Modules\Payment\Providers\PaymentServiceProvider;
use App\Modules\Reporting\Providers\ReportingServiceProvider;
use App\Modules\Settings\Providers\SettingsServiceProvider;

return [
    /*
    |--------------------------------------------------------------------------
    | Modular Monolith Feature Providers
    |--------------------------------------------------------------------------
    |
    | Register self-contained module service providers under app/Modules/*.
    | Each provider binds its own contracts, registers its ModuleDefinition,
    | MenuRegistry items, Inertia namespace, migrations, and routes.
    |
    */
    'providers' => [
        SettingsServiceProvider::class,
        AccessControlServiceProvider::class,
        CatalogServiceProvider::class,
        CashManagementServiceProvider::class,
        DiscountsServiceProvider::class,
        PaymentServiceProvider::class,
        OrderServiceProvider::class,
        ReportingServiceProvider::class,
        OnlineOrderingServiceProvider::class,
    ],
];
