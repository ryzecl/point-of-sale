<?php

namespace App\Modules\OnlineOrdering\Providers;

use App\Enums\PermissionName;
use App\Support\Modules\MenuItemDefinition;
use App\Support\Modules\MenuRegistry;
use App\Support\Modules\ModuleDefinition;
use App\Support\Modules\ModuleRegistry;
use Illuminate\Support\ServiceProvider;

class OnlineOrderingServiceProvider extends ServiceProvider
{
    public function boot(ModuleRegistry $modules, MenuRegistry $menu): void
    {
        $modules->register(new ModuleDefinition(
            key: 'online_ordering',
            name: 'Public Online Ordering (QR Table)',
            description: 'Enables shareable table ordering links (/order/{token}) so guests can browse the menu and submit self-orders directly into the Orders queue.',
            category: 'channels',
            defaultEnabled: false,
            locked: false,
            impact: 'When off, /online-ordering/tables and all public /order/{token} links return 404.',
        ));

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
