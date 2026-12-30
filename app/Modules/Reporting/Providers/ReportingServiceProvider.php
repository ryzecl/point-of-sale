<?php

namespace App\Modules\Reporting\Providers;

use App\Enums\PermissionName;
use App\Support\Modules\MenuItemDefinition;
use App\Support\Modules\MenuRegistry;
use App\Support\Modules\ModuleDefinition;
use App\Support\Modules\ModuleRegistry;
use Illuminate\Support\ServiceProvider;

class ReportingServiceProvider extends ServiceProvider
{
    public function boot(ModuleRegistry $modules, MenuRegistry $menu): void
    {
        $modules->register(new ModuleDefinition(
            key: 'sales_reports',
            name: 'Sales Reports & Excel Export',
            description: 'Enables the /reports/sales analytics page and .xlsx export downloads.',
            category: 'analytics',
            defaultEnabled: true,
            locked: false,
            impact: 'When off, /reports/sales returns 404 and the Sales Report sidebar item is hidden.',
        ));

        $modules->registerInertiaNamespace('Reporting', __DIR__.'/../Resources/js/Pages');

        $menu->register(new MenuItemDefinition(
            group: 'Overview',
            title: 'Dashboard',
            href: '/dashboard',
            icon: 'layout-grid',
            permissions: [PermissionName::DASHBOARD_VIEW->value],
            order: 10,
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

        $this->loadViewsFrom(__DIR__.'/../Resources/views', 'reporting');
        $this->loadRoutesFrom(__DIR__.'/../Routes/web.php');
    }
}
