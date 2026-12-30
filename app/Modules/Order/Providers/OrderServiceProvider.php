<?php

namespace App\Modules\Order\Providers;

use App\Contracts\OrderingGateway;
use App\Enums\PermissionName;
use App\Modules\Order\Console\Commands\ExpirePendingOrdersCommand;
use App\Modules\Order\Services\CoreOrderingGateway;
use App\Support\Modules\MenuItemDefinition;
use App\Support\Modules\MenuRegistry;
use App\Support\Modules\ModuleDefinition;
use App\Support\Modules\ModuleRegistry;
use Illuminate\Support\ServiceProvider;

class OrderServiceProvider extends ServiceProvider
{
    public function register(): void
    {
        $this->app->bind(OrderingGateway::class, CoreOrderingGateway::class);
    }

    public function boot(ModuleRegistry $modules, MenuRegistry $menu): void
    {
        $modules->register(new ModuleDefinition(
            key: 'kitchen_workflow',
            name: 'Kitchen Workflow (Cooked Step)',
            description: 'Adds the Chef preparation stage (Settlement -> Cooked -> Served) for cafes and restaurants.',
            category: 'operations',
            defaultEnabled: true,
            locked: false,
            impact: 'When off, paid orders go directly from Settlement to Served for retail counters.',
        ));

        $modules->registerInertiaNamespace('Order', __DIR__.'/../Resources/js/Pages');

        $menu->register(new MenuItemDefinition(
            group: 'Operations',
            title: 'Cashier',
            href: '/cashier',
            icon: 'shopping-cart',
            permissions: [PermissionName::POS_ACCESS->value],
            order: 10,
        ));

        $menu->register(new MenuItemDefinition(
            group: 'Operations',
            title: 'Orders',
            href: '/orders',
            icon: 'clipboard-pen',
            permissions: [PermissionName::ORDER_ACCESS->value],
            order: 20,
        ));

        if ($this->app->runningInConsole()) {
            $this->commands([
                ExpirePendingOrdersCommand::class,
            ]);
        }

        $this->loadMigrationsFrom(__DIR__.'/../Database/Migrations');
        $this->loadRoutesFrom(__DIR__.'/../Routes/web.php');
    }
}
