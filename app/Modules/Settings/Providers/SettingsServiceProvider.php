<?php

namespace App\Modules\Settings\Providers;

use App\Contracts\AppSettingsStore;
use App\Contracts\TransactionalMailer;
use App\Enums\PermissionName;
use App\Modules\Settings\Services\Email\EmailManager;
use App\Modules\Settings\Services\SettingService;
use App\Support\Modules\MenuItemDefinition;
use App\Support\Modules\MenuRegistry;
use App\Support\Modules\ModuleRegistry;
use Illuminate\Support\ServiceProvider;

class SettingsServiceProvider extends ServiceProvider
{
    public function register(): void
    {
        $this->app->singleton(SettingService::class);
        $this->app->alias(SettingService::class, AppSettingsStore::class);
        $this->app->bind(TransactionalMailer::class, EmailManager::class);
    }

    public function boot(ModuleRegistry $modules, MenuRegistry $menu): void
    {
        $modules->registerInertiaNamespace('Settings', __DIR__.'/../Resources/js/Pages');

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

        $this->loadMigrationsFrom(__DIR__.'/../Database/Migrations');
        $this->loadRoutesFrom(__DIR__.'/../Routes/web.php');
    }
}
