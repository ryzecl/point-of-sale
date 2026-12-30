<?php

namespace Tests\Feature;

use App\Enums\OrderStatus;
use App\Enums\PermissionName;
use App\Models\Role;
use App\Models\User;
use App\Modules\Order\Models\Order;
use App\Support\Modules\ModuleRegistry;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\File;
use Illuminate\Support\Facades\View;
use Spatie\Permission\Models\Permission;
use Tests\TestCase;

class ModuleSystemTest extends TestCase
{
    use RefreshDatabase;

    private User $superAdmin;

    private User $admin;

    private User $cashier;

    protected function setUp(): void
    {
        parent::setUp();

        foreach ([
            PermissionName::DASHBOARD_VIEW->value,
            PermissionName::POS_ACCESS->value,
            PermissionName::ORDER_ACCESS->value,
            PermissionName::REPORT_VIEW->value,
            PermissionName::SETTING_STORE_MANAGE->value,
            PermissionName::SETTING_MODULES_MANAGE->value,
        ] as $permissionName) {
            Permission::firstOrCreate(['name' => $permissionName]);
        }

        $superAdminRole = Role::firstOrCreate(['name' => 'super_admin']);
        $adminRole = Role::firstOrCreate(['name' => 'admin']);
        $adminRole->givePermissionTo([
            PermissionName::SETTING_STORE_MANAGE->value,
            PermissionName::REPORT_VIEW->value,
        ]);
        $cashierRole = Role::firstOrCreate(['name' => 'cashier']);
        $cashierRole->givePermissionTo([
            PermissionName::POS_ACCESS->value,
            PermissionName::ORDER_ACCESS->value,
        ]);

        $this->superAdmin = User::factory()->create();
        $this->superAdmin->assignRole($superAdminRole);

        $this->admin = User::factory()->create();
        $this->admin->assignRole($adminRole);

        $this->cashier = User::factory()->create();
        $this->cashier->assignRole($cashierRole);
    }

    public function test_only_super_admin_can_update_modules(): void
    {
        $this->actingAs($this->admin)
            ->put(route('app-settings.modules.update'), [
                'modules' => ['sales_reports' => false],
            ])
            ->assertForbidden();

        $this->actingAs($this->superAdmin)
            ->put(route('app-settings.modules.update'), [
                'modules' => ['sales_reports' => false],
            ])
            ->assertRedirect();

        $this->assertFalse(app(ModuleRegistry::class)->isEnabled('sales_reports'));
    }

    public function test_disabling_sales_reports_returns_404(): void
    {
        app(ModuleRegistry::class)->setEnabled('sales_reports', false);

        $this->actingAs($this->admin)
            ->get(route('reports.sales'))
            ->assertNotFound();

        app(ModuleRegistry::class)->setEnabled('sales_reports', true);

        $this->actingAs($this->admin)
            ->get(route('reports.sales'))
            ->assertOk();
    }

    public function test_disabling_kitchen_workflow_allows_direct_settlement_to_served(): void
    {
        app(ModuleRegistry::class)->setEnabled('kitchen_workflow', false);

        $order = Order::create([
            'order_code' => 'TRX-RETAIL-001',
            'customer_name' => 'Walk-in',
            'user_id' => $this->cashier->id,
            'subtotal' => 20000,
            'tax_rate' => 0.1,
            'tax' => 2000,
            'grand_total' => 22000,
            'status' => OrderStatus::SETTLEMENT,
            'table_number' => 0,
            'payment_method' => 'cash',
            'payment_provider' => 'cash',
            'payment_amount' => 22000,
            'change_amount' => 0,
            'discount' => 0,
        ]);

        $this->actingAs($this->cashier)
            ->post(route('orders.updateStatus', $order))
            ->assertRedirect();

        $this->assertEquals(OrderStatus::SERVED, $order->fresh()->status);
    }

    public function test_all_modules_respect_strict_boundaries_and_resolve_assets(): void
    {
        $modulesRoot = app_path('Modules');
        $violations = [];

        foreach (File::directories($modulesRoot) as $moduleDir) {
            $moduleName = basename($moduleDir);
            $testsRoot = realpath($moduleDir.'/Tests');

            foreach (File::allFiles($moduleDir) as $file) {
                if ($file->getExtension() !== 'php') {
                    continue;
                }

                $realPath = realpath($file->getPathname());

                if ($testsRoot !== false && $realPath !== false && str_starts_with($realPath, $testsRoot)) {
                    continue;
                }

                $contents = File::get($file->getPathname());

                if (preg_match_all('/App\\\\Modules\\\\([A-Za-z0-9_]+)\\\\/', $contents, $matches) > 0) {
                    foreach (array_unique($matches[1]) as $referencedModule) {
                        if ($referencedModule !== $moduleName) {
                            $violations[] = "{$moduleName}/{$file->getRelativePathname()} references {$referencedModule}";
                        }
                    }
                }
            }
        }

        $this->assertSame([], $violations, "Cross-module violations found:\n".implode("\n", $violations));

        $modules = app(ModuleRegistry::class);
        $pages = [
            'Settings::Index',
            'AccessControl::users/Index',
            'AccessControl::users/Show',
            'AccessControl::roles/Index',
            'Catalog::items/Index',
            'Catalog::items/Show',
            'Catalog::categories/Index',
            'Discounts::admin/Index',
            'Order::cashier/Index',
            'Order::orders/Index',
            'Order::orders/Show',
            'Reporting::dashboard/Index',
            'Reporting::sales/Index',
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
        $this->assertTrue(View::exists('reporting::exports.sales'));
    }
}
