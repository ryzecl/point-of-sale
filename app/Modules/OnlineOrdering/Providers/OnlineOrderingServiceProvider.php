<?php

namespace App\Modules\OnlineOrdering\Providers;

use App\Enums\PermissionName;
use App\Modules\OnlineOrdering\Handlers\StorefrontHomeHandler;
use App\Support\Modules\MenuItemDefinition;
use App\Support\Modules\MenuRegistry;
use App\Support\Modules\ModuleDefinition;
use App\Support\Modules\ModuleOptionDefinition;
use App\Support\Modules\ModuleRegistry;
use Illuminate\Support\ServiceProvider;

class OnlineOrderingServiceProvider extends ServiceProvider
{
    public function boot(ModuleRegistry $modules, MenuRegistry $menu): void
    {
        $modules->register(new ModuleDefinition(
            key: 'online_ordering',
            name: 'Public Online Ordering (Storefront & QR Table)',
            description: 'Enables the public catalog storefront (/menu or /), search & filters, and shareable table QR links (/order/{token}) that feed pending orders into the Orders queue.',
            category: 'channels',
            defaultEnabled: false,
            locked: false,
            impact: 'When off, /menu, /online-ordering/tables, and /order/{token} return 404, and / reverts to the POS landing page.',
            options: [
                new ModuleOptionDefinition(
                    key: 'take_over_homepage',
                    label: 'Use Public Storefront as Homepage (/)',
                    description: 'When on, visitors opening / see the public menu catalog directly. When off, / stays the POS landing page and links to /menu.',
                    default: true,
                ),
                new ModuleOptionDefinition(
                    key: 'allow_open_storefront_checkout',
                    label: 'Allow Open Checkout on / and /menu',
                    description: 'When off, / and /menu display a read-only menu catalog; orders can only be placed by scanning a Table QR code.',
                    default: true,
                ),
                new ModuleOptionDefinition(
                    key: 'require_table_pin',
                    label: 'Require Daily 4-Digit Store PIN',
                    description: 'Guests must enter today\'s 4-digit PIN shown at the counter or table board before submitting an order.',
                    default: false,
                ),
                new ModuleOptionDefinition(
                    key: 'require_online_payment',
                    label: 'Require Online Payment on Storefront',
                    description: 'When on, storefront orders at / or /menu must use non-cash payment to prevent unpaid orders from locking stock.',
                    default: false,
                ),
            ],
        ));

        $modules->registerHomeHandler($this->app->make(StorefrontHomeHandler::class));

        $menu->register(new MenuItemDefinition(
            group: 'Channels',
            title: 'Table QR Links',
            href: '/online-ordering/tables',
            icon: 'qr-code',
            permissions: [PermissionName::POS_ACCESS->value],
            module: 'online_ordering',
            order: 10,
        ));

        $this->loadRoutesFrom(__DIR__.'/../Routes/web.php');
    }
}
