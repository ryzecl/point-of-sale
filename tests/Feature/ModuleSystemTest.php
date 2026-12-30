<?php

namespace Tests\Feature;

use App\Enums\OrderStatus;
use App\Enums\PermissionName;
use App\Models\Item;
use App\Models\Order;
use App\Models\Role;
use App\Models\TableToken;
use App\Models\User;
use App\Support\Modules\ModuleRegistry;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use Spatie\Permission\Models\Permission;
use Tests\TestCase;

class ModuleSystemTest extends TestCase
{
    use RefreshDatabase;

    private User $superAdmin;

    private User $admin;

    private User $cashier;

    private Item $item;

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

        DB::table('categories')->insert([
            ['id' => 1, 'cat_name' => 'drink', 'created_at' => now(), 'updated_at' => now()],
        ]);

        $this->item = Item::factory()->create([
            'category_id' => 1,
            'price' => 20000,
            'stock' => 10,
            'is_active' => true,
        ]);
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

    public function test_online_ordering_module_toggle_and_public_order_flow(): void
    {
        // Off by default: routes return 404.
        $this->actingAs($this->cashier)
            ->get('/online-ordering/tables')
            ->assertNotFound();

        $this->get('/order/nonexistent-token')
            ->assertNotFound();

        // Enable module as Super Admin.
        app(ModuleRegistry::class)->setEnabled('online_ordering', true);

        $this->actingAs($this->cashier)
            ->post('/online-ordering/tables', [
                'table_number' => 7,
                'valid_hours' => 24,
            ])
            ->assertRedirect();

        $token = TableToken::where('table_number', 7)->firstOrFail();

        $this->get("/order/{$token->token}")
            ->assertOk();

        $this->post("/order/{$token->token}", [
            'customerName' => 'Table Guest',
            'paymentMethod' => 'cash',
            'note' => 'Less ice',
            'cart' => [
                ['id' => $this->item->id, 'quantity' => 2],
            ],
        ])
            ->assertRedirect()
            ->assertSessionHas('orderSuccess');

        $this->assertDatabaseHas('orders', [
            'customer_name' => 'Table Guest',
            'table_number' => 7,
            'status' => OrderStatus::PENDING->value,
        ]);

        $this->assertEquals(8, $this->item->fresh()->stock);
    }
}
