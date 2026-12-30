<?php

namespace App\Modules\OnlineOrdering\Tests;

use App\Support\Modules\ModuleRegistry;
use Illuminate\Support\Facades\File;
use Illuminate\Support\Facades\View;
use Tests\TestCase;

class ModuleBoundaryTest extends TestCase
{
    public function test_online_ordering_runtime_does_not_import_core_models_services_or_resources(): void
    {
        $moduleRoot = app_path('Modules/OnlineOrdering');
        $testsRoot = realpath($moduleRoot.'/Tests');
        $forbiddenPatterns = [
            '/^\s*use\s+App\\\\Models\\\\/m',
            '/^\s*use\s+App\\\\Services\\\\/m',
            '/^\s*use\s+App\\\\Http\\\\Resources\\\\/m',
            '/Order::observe\s*\(/',
        ];

        $violations = [];

        foreach (File::allFiles($moduleRoot) as $file) {
            if ($file->getExtension() !== 'php') {
                continue;
            }

            $realPath = realpath($file->getPathname());

            if ($testsRoot !== false && $realPath !== false && str_starts_with($realPath, $testsRoot)) {
                continue;
            }

            $contents = File::get($file->getPathname());

            foreach ($forbiddenPatterns as $pattern) {
                if (preg_match($pattern, $contents) === 1) {
                    $violations[] = $file->getRelativePathname()." matched {$pattern}";
                }
            }
        }

        $this->assertSame([], $violations, "Module boundary violations found:\n".implode("\n", $violations));
    }

    public function test_online_ordering_inertia_pages_and_blade_views_resolve(): void
    {
        $modules = app(ModuleRegistry::class);
        $pages = [
            'OnlineOrdering::admin/tables/Index',
            'OnlineOrdering::public/catalog/Index',
            'OnlineOrdering::public/checkout/Index',
            'OnlineOrdering::public/orders/Index',
            'OnlineOrdering::public/orders/Show',
            'OnlineOrdering::public/table-menu/Index',
        ];

        foreach ($pages as $component) {
            $this->assertFileExists(app('inertia.view-finder')->find($component));
            $this->assertFileExists(base_path($modules->resolveVitePageEntry($component)));
        }

        $this->assertTrue(View::exists('online-ordering::mail.order'));
        $this->assertTrue(View::exists('online-ordering::mail.verification-code'));
    }
}
