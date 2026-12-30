<?php

namespace App\Console\Commands;

use Illuminate\Console\Command;
use Illuminate\Support\Facades\File;
use Illuminate\Support\Str;

class MakeModuleCommand extends Command
{
    protected $signature = 'make:module {name : PascalCase module name (e.g. Discounts)} {--key= : Optional snake_case module key} {--description= : Short module description}';

    protected $description = 'Scaffold a toggleable hybrid module under app/Modules/{Name}';

    public function handle(): int
    {
        $name = Str::studly((string) $this->argument('name'));
        $key = (string) ($this->option('key') ?: Str::snake($name));
        $slug = Str::kebab($name);
        $description = (string) ($this->option('description') ?: "Optional {$name} feature module.");
        $basePath = app_path("Modules/{$name}");

        if (File::exists($basePath)) {
            $this->error("Module [{$name}] already exists at {$basePath}.");

            return self::FAILURE;
        }

        $directories = [
            "{$basePath}/Contracts",
            "{$basePath}/Database/Migrations",
            "{$basePath}/Database/Seeders",
            "{$basePath}/Events",
            "{$basePath}/Listeners",
            "{$basePath}/Http/Controllers",
            "{$basePath}/Http/Requests",
            "{$basePath}/Models",
            "{$basePath}/Services",
            "{$basePath}/Resources/js/Pages",
            "{$basePath}/Resources/js/Components",
            "{$basePath}/Resources/views",
            "{$basePath}/Routes",
            "{$basePath}/Providers",
            "{$basePath}/Tests",
        ];

        foreach ($directories as $directory) {
            File::makeDirectory($directory, 0755, true);
        }

        File::put(
            "{$basePath}/Providers/{$name}ServiceProvider.php",
            <<<PHP
<?php

namespace App\\Modules\\{$name}\\Providers;

use App\\Support\\Modules\\MenuItemDefinition;
use App\\Support\\Modules\\MenuRegistry;
use App\\Support\\Modules\\ModuleDefinition;
use App\\Support\\Modules\\ModuleRegistry;
use Illuminate\\Support\\ServiceProvider;

class {$name}ServiceProvider extends ServiceProvider
{
    public function boot(ModuleRegistry \$modules, MenuRegistry \$menu): void
    {
        \$modules->register(new ModuleDefinition(
            key: '{$key}',
            name: '{$name}',
            description: '{$description}',
            category: 'operations',
            defaultEnabled: false,
            locked: false,
            impact: 'When off, routes under /{$slug} return 404 and the menu link is hidden.',
        ));

        \$modules->registerInertiaNamespace('{$name}', __DIR__.'/../Resources/js/Pages');

        \$menu->register(new MenuItemDefinition(
            group: 'Operations',
            title: '{$name}',
            href: '/{$slug}',
            icon: 'layout-grid',
            permissions: ['dashboard.view'],
            module: '{$key}',
            order: 50,
        ));

        \$this->loadMigrationsFrom(__DIR__.'/../Database/Migrations');
        \$this->loadViewsFrom(__DIR__.'/../Resources/views', '{$slug}');
        \$this->loadRoutesFrom(__DIR__.'/../Routes/web.php');
        \$this->loadRoutesFrom(__DIR__.'/../Routes/api.php');
    }
}
PHP,
        );

        File::put(
            "{$basePath}/Http/Controllers/{$name}Controller.php",
            <<<PHP
<?php

namespace App\\Modules\\{$name}\\Http\\Controllers;

use App\\Http\\Controllers\\Controller;
use Inertia\\Inertia;
use Inertia\\Response;

class {$name}Controller extends Controller
{
    public function index(): Response
    {
        return Inertia::render('{$name}::Index');
    }
}
PHP,
        );

        File::put(
            "{$basePath}/Routes/web.php",
            <<<PHP
<?php

use App\\Modules\\{$name}\\Http\\Controllers\\{$name}Controller;
use Illuminate\\Support\\Facades\\Route;

Route::middleware(['web', 'auth', 'verified', 'module:{$key}'])
    ->prefix('{$slug}')
    ->name('{$key}.')
    ->group(function (): void {
        Route::get('/', [{$name}Controller::class, 'index'])->name('index');
    });
PHP,
        );

        File::put(
            "{$basePath}/Routes/api.php",
            <<<PHP
<?php

use Illuminate\\Support\\Facades\\Route;

Route::middleware(['api', 'module:{$key}'])
    ->prefix('api/{$slug}')
    ->name('api.{$key}.')
    ->group(function (): void {
        // Register module API routes here.
    });
PHP,
        );

        File::put(
            "{$basePath}/Resources/js/Pages/Index.tsx",
            <<<TSX
import { Head } from '@inertiajs/react';
import Heading from '@/components/heading';

export default function {$name}Index() {
    return (
        <div className="space-y-6 p-4 md:p-6">
            <Head title="{$name}" />
            <Heading
                title="{$name}"
                description="{$description}"
            />
        </div>
    );
}
TSX,
        );

        File::put(
            "{$basePath}/Tests/{$name}ModuleTest.php",
            <<<PHP
<?php

namespace App\\Modules\\{$name}\\Tests;

use App\\Support\\Modules\\ModuleRegistry;
use Tests\\TestCase;

class {$name}ModuleTest extends TestCase
{
    public function test_module_is_registered_and_inertia_page_resolves(): void
    {
        \$modules = app(ModuleRegistry::class);

        \$this->assertTrue(\$modules->has('{$key}'));
        \$this->assertFileExists(app('inertia.view-finder')->find('{$name}::Index'));
        \$this->assertFileExists(base_path(\$modules->resolveVitePageEntry('{$name}::Index')));
    }
}
PHP,
        );

        $this->info("Module [{$name}] created at app/Modules/{$name}.");
        $this->line("Register App\\Modules\\{$name}\\Providers\\{$name}ServiceProvider::class in config/modules.php.");

        return self::SUCCESS;
    }
}
