<?php

namespace App\Modules\AccessControl\Providers;

use App\Enums\PermissionName;
use App\Support\Modules\MenuItemDefinition;
use App\Support\Modules\MenuRegistry;
use App\Support\Modules\ModuleRegistry;
use Illuminate\Support\ServiceProvider;

class AccessControlServiceProvider extends ServiceProvider
{
    public function boot(ModuleRegistry $modules, MenuRegistry $menu): void
    {
        $modules->registerInertiaNamespace('AccessControl', __DIR__.'/../Resources/js/Pages');

        $menu->register(new MenuItemDefinition(
            group: 'Access Control',
            title: 'Users',
            href: '/users',
            icon: 'users',
            permissions: [PermissionName::USER_VIEW->value],
            order: 10,
        ));

        $menu->register(new MenuItemDefinition(
            group: 'Access Control',
            title: 'Roles',
            href: '/roles',
            icon: 'shield-user',
            permissions: [PermissionName::ROLE_VIEW->value],
            order: 20,
        ));

        $this->loadRoutesFrom(__DIR__.'/../Routes/web.php');
    }
}
