<?php

namespace App\Providers;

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

        $this->app->afterResolving('inertia.view-finder', function ($finder, $app): void {
            /** @var ModuleRegistry $modules */
            $modules = $app->make(ModuleRegistry::class);

            foreach ($modules->inertiaNamespaces() as $namespace => $directory) {
                $finder->addNamespace($namespace, $directory);
            }
        });

        // Register module providers during register() so their contract bindings
        // (e.g. AppSettingsStore) are available before any provider's boot().
        foreach (config('modules.providers', []) as $providerClass) {
            if (class_exists($providerClass)) {
                $this->app->register($providerClass);
            }
        }
    }

    public function boot(ModuleRegistry $modules): void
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
    }
}
