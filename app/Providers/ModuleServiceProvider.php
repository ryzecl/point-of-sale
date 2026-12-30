<?php

namespace App\Providers;

use App\Enums\PermissionName;
use App\Support\Modules\MenuItemDefinition;
use App\Support\Modules\MenuRegistry;
use App\Support\Modules\ModuleDefinition;
use App\Support\Modules\ModuleRegistry;
use Illuminate\Support\ServiceProvider;

class ModuleServiceProvider extends ServiceProvider
{
    public function register(): void
    {
        $this->app->singleton(ModuleRegistry::class);
        $this->app->singleton(MenuRegistry::class);
    }

    public function boot(ModuleRegistry $modules, MenuRegistry $menu): void
    {
        $this->registerCoreModules($modules);
        $this->registerCoreMenus($menu);

        foreach (config('modules.providers', []) as $providerClass) {
            if (class_exists($providerClass)) {
                $this->app->register($providerClass);
            }
        }
    }

    private function registerCoreModules(ModuleRegistry $modules): void
    {
        $modules->register(new ModuleDefinition(
            key: 'core_pos',
            name: 'Core POS & Catalog',
            description: 'Dashboard, cashier checkout, orders list, menu catalog, categories, users, and RBAC.',
            category: 'core',
            defaultEnabled: true,
            locked: true,
            impact: 'Always active because all optional modules depend on this core.',
        ));

        $modules->register(new ModuleDefinition(
            key: 'kitchen_workflow',
            name: 'Kitchen Workflow (Cooked Step)',
            description: 'Adds the Chef preparation stage (Settlement -> Cooked -> Served) for cafes and restaurants.',
            category: 'operations',
            defaultEnabled: true,
            locked: false,
            impact: 'When off, paid orders go directly from Settlement to Served for retail counters.',
        ));

        $modules->register(new ModuleDefinition(
            key: 'sales_reports',
            name: 'Sales Reports & Excel Export',
            description: 'Enables the /reports/sales analytics page and .xlsx export downloads.',
            category: 'analytics',
            defaultEnabled: true,
            locked: false,
            impact: 'When off, /reports/sales returns 404 and the Sales Report sidebar item is hidden.',
        ));
    }

    private function registerCoreMenus(MenuRegistry $menu): void
    {
        $menu->register(new MenuItemDefinition(
            group: 'Overview',
            title: 'Dashboard',
            href: '/dashboard',
            icon: 'layout-grid',
            permissions: [PermissionName::DASHBOARD_VIEW->value],
            order: 10,
        ));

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

        $menu->register(new MenuItemDefinition(
            group: 'Analytics',
            title: 'Sales Report',
            href: '/reports/sales',
            icon: 'chart-line',
            permissions: [PermissionName::REPORT_VIEW->value],
            module: 'sales_reports',
            order: 10,
        ));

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

        $menu->register(new MenuItemDefinition(
            group: 'System',
            title: 'App Settings',
            href: '/app-settings',
            icon: 'settings',
            permissions: [
                PermissionName::SETTING_STORE_MANAGE->value,
                PermissionName::SETTING_PAYMENT_MANAGE->value,
                PermissionName::SETTING_MODULES_MANAGE->value,
            ],
            order: 10,
        ));
    }
}
