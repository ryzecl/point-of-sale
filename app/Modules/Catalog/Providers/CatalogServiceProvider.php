<?php

namespace App\Modules\Catalog\Providers;

use App\Contracts\CatalogGateway;
use App\Enums\PermissionName;
use App\Modules\Catalog\Services\CoreCatalogGateway;
use App\Support\Modules\MenuItemDefinition;
use App\Support\Modules\MenuRegistry;
use App\Support\Modules\ModuleRegistry;
use Illuminate\Support\ServiceProvider;

class CatalogServiceProvider extends ServiceProvider
{
    public function register(): void
    {
        $this->app->bind(CatalogGateway::class, CoreCatalogGateway::class);
    }

    public function boot(ModuleRegistry $modules, MenuRegistry $menu): void
    {
        $modules->registerInertiaNamespace('Catalog', __DIR__.'/../Resources/js/Pages');

        $menu->register(new MenuItemDefinition(
            group: 'Catalog',
            title: 'Menu',
            href: '/items',
            icon: 'notepad-text',
            permissions: [PermissionName::ITEM_VIEW->value],
            order: 10,
        ));

        $menu->register(new MenuItemDefinition(
            group: 'Catalog',
            title: 'Categories',
            href: '/categories',
            icon: 'tags',
            permissions: [PermissionName::CATEGORY_VIEW->value],
            order: 20,
        ));

        $this->loadMigrationsFrom(__DIR__.'/../Database/Migrations');
        $this->loadRoutesFrom(__DIR__.'/../Routes/web.php');
    }
}
