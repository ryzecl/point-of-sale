<?php

namespace App\Modules\CashManagement\Providers;

use App\Contracts\CashDrawerGateway;
use App\Enums\PermissionName;
use App\Modules\CashManagement\Services\CashDrawerService;
use App\Support\Modules\MenuItemDefinition;
use App\Support\Modules\MenuRegistry;
use App\Support\Modules\ModuleDefinition;
use App\Support\Modules\ModuleRegistry;
use Illuminate\Support\ServiceProvider;

class CashManagementServiceProvider extends ServiceProvider
{
    public function register(): void
    {
        $this->app->bind(CashDrawerGateway::class, CashDrawerService::class);
    }

    public function boot(ModuleRegistry $modules, MenuRegistry $menu): void
    {
        $modules->register(new ModuleDefinition(
            key: 'cash_management',
            name: 'Cash Drawer & Closing',
            description: 'Open and close the cash register, record cash movements, and reconcile the physical drawer.',
            category: 'operations',
            defaultEnabled: true,
            locked: true,
            impact: 'Required by the cashier flow when taking cash payments.',
        ));

        $modules->registerInertiaNamespace('CashManagement', __DIR__.'/../Resources/js/Pages');

        $menu->register(new MenuItemDefinition(
            group: 'Operations',
            title: 'Cash Closing',
            href: '/cash-register',
            icon: 'banknote',
            permissions: [PermissionName::CASH_SHIFT_VIEW->value],
            module: 'cash_management',
            order: 30,
        ));

        $this->loadMigrationsFrom(__DIR__.'/../Database/Migrations');
        $this->loadRoutesFrom(__DIR__.'/../Routes/web.php');
    }
}
