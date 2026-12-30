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

    public function test_homepage_switches_dynamically_with_online_ordering_and_option(): void
    {
        // Default: online_ordering is OFF -> / renders welcome.
        $this->get('/')
            ->assertOk()
            ->assertInertia(fn ($page) => $page->component('welcome'));

        $this->get('/menu')->assertNotFound();

        // Enable module with take_over_homepage ON -> / renders PublicStorefront.
        app(ModuleRegistry::class)->setMany(
            ['online_ordering' => true],
            ['online_ordering' => ['take_over_homepage' => true]],
        );

        $this->get('/?search='.$this->item->name.'&stock_status=available')
            ->assertOk()
            ->assertInertia(fn ($page) => $page
                ->component('modules/online-ordering/PublicStorefront')
                ->where('basePath', '/')
                ->has('items.data', 1)
            );

        // Turn take_over_homepage OFF -> / returns to welcome while /menu serves storefront.
        app(ModuleRegistry::class)->setOption('online_ordering', 'take_over_homepage', false);

        $this->get('/')
            ->assertOk()
            ->assertInertia(fn ($page) => $page->component('welcome'));

        $this->get('/menu')
            ->assertOk()
            ->assertInertia(fn ($page) => $page
                ->component('modules/online-ordering/PublicStorefront')
                ->where('basePath', '/menu')
            );
    }

    public function test_storefront_order_creates_pending_takeaway_and_enforces_require_online_payment(): void
    {
        app(ModuleRegistry::class)->setMany(
            ['online_ordering' => true],
            ['online_ordering' => ['require_online_payment' => false]],
        );

        $this->post('/menu/order', [
            'customerName' => 'Storefront Guest',
            'orderType' => 'takeaway',
            'tableNumber' => null,
            'paymentMethod' => 'cash',
            'cart' => [
                ['id' => $this->item->id, 'quantity' => 1],
            ],
        ])
            ->assertRedirect()
            ->assertSessionHas('orderSuccess');

        $this->assertDatabaseHas('orders', [
            'customer_name' => 'Storefront Guest',
            'table_number' => 0,
            'status' => OrderStatus::PENDING->value,
        ]);

        // When require_online_payment is enabled, cash storefront orders are rejected.
        app(ModuleRegistry::class)->setOption('online_ordering', 'require_online_payment', true);

        $this->post('/menu/order', [
            'customerName' => 'Blocked Cash Guest',
            'orderType' => 'takeaway',
            'paymentMethod' => 'cash',
            'cart' => [
                ['id' => $this->item->id, 'quantity' => 1],
            ],
        ])->assertSessionHasErrors('paymentMethod');
    }

    public function test_permanent_table_token_and_regenerate_flow(): void
    {
        app(ModuleRegistry::class)->setEnabled('online_ordering', true);

        $this->actingAs($this->cashier)
            ->post('/online-ordering/tables', [
                'table_number' => 12,
                'is_permanent' => true,
            ])
            ->assertRedirect();

        $token = TableToken::where('table_number', 12)->firstOrFail();
        $this->assertNull($token->expires_at);
        $this->assertTrue($token->isValid());

        $oldTokenValue = $token->token;

        $this->get("/order/{$oldTokenValue}")
            ->assertOk()
            ->assertInertia(fn ($page) => $page->where('tokenValid', true));

        $this->actingAs($this->cashier)
            ->patch("/online-ordering/tables/{$token->id}/regenerate")
            ->assertRedirect();

        $token->refresh();
        $this->assertNotEquals($oldTokenValue, $token->token);

        $this->get("/order/{$oldTokenValue}")
            ->assertOk()
            ->assertInertia(fn ($page) => $page->where('tokenValid', false));

        $this->get("/order/{$token->token}")
            ->assertOk()
            ->assertInertia(fn ($page) => $page->where('tokenValid', true));
    }

    public function test_open_storefront_checkout_can_be_disabled_to_read_only(): void
    {
        app(ModuleRegistry::class)->setMany(
            ['online_ordering' => true],
            ['online_ordering' => ['allow_open_storefront_checkout' => false]],
        );

        $this->get('/')
            ->assertOk()
            ->assertInertia(fn ($page) => $page
                ->component('modules/online-ordering/PublicStorefront')
                ->where('checkoutAllowed', false)
            );

        $this->post('/menu/order', [
            'customerName' => 'Direct Web Guest',
            'orderType' => 'takeaway',
            'paymentMethod' => 'cash',
            'cart' => [
                ['id' => $this->item->id, 'quantity' => 1],
            ],
        ])->assertForbidden();
    }

    public function test_daily_store_pin_blocks_wrong_pin_and_supports_rotation(): void
    {
        app(ModuleRegistry::class)->setMany(
            ['online_ordering' => true],
            ['online_ordering' => ['require_table_pin' => true]],
        );

        $pinService = app(\App\Modules\OnlineOrdering\Services\StorePinService::class);
        $validPin = $pinService->getTodayPin();

        $this->post('/menu/order', [
            'customerName' => 'No Pin Guest',
            'orderType' => 'takeaway',
            'paymentMethod' => 'cash',
            'storePin' => '9999' === $validPin ? '0000' : '9999',
            'cart' => [
                ['id' => $this->item->id, 'quantity' => 1],
            ],
        ])->assertSessionHasErrors('storePin');

        $this->post('/menu/order', [
            'customerName' => 'Valid Pin Guest',
            'orderType' => 'takeaway',
            'paymentMethod' => 'cash',
            'storePin' => $validPin,
            'cart' => [
                ['id' => $this->item->id, 'quantity' => 1],
            ],
        ])
            ->assertRedirect()
            ->assertSessionHas('orderSuccess');

        $this->actingAs($this->cashier)
            ->post('/online-ordering/pin/rotate')
            ->assertRedirect();

        $newPin = $pinService->getTodayPin();
        $this->assertTrue($pinService->verify($newPin));
    }

    public function test_expire_pending_orders_command_restores_stock_only_for_stale_pending(): void
    {
        $staleOrder = Order::create([
            'order_code' => 'TRX-STALE-001',
            'customer_name' => 'Stale Guest',
            'user_id' => $this->cashier->id,
            'subtotal' => 20000,
            'tax_rate' => 0.1,
            'tax' => 2000,
            'grand_total' => 22000,
            'status' => OrderStatus::PENDING,
            'table_number' => 1,
            'payment_method' => 'transfer',
            'payment_provider' => 'midtrans',
            'payment_amount' => 22000,
            'change_amount' => 0,
            'discount' => 0,
        ]);
        $staleOrder->orderItems()->create([
            'item_id' => $this->item->id,
            'quantity' => 2,
            'price' => 20000,
            'tax' => 2000,
            'total_price' => 44000,
        ]);
        $staleOrder->forceFill(['created_at' => now()->subMinutes(30)])->saveQuietly();

        $freshOrder = Order::create([
            'order_code' => 'TRX-FRESH-001',
            'customer_name' => 'Fresh Guest',
            'user_id' => $this->cashier->id,
            'subtotal' => 20000,
            'tax_rate' => 0.1,
            'tax' => 2000,
            'grand_total' => 22000,
            'status' => OrderStatus::PENDING,
            'table_number' => 2,
            'payment_method' => 'transfer',
            'payment_provider' => 'midtrans',
            'payment_amount' => 22000,
            'change_amount' => 0,
            'discount' => 0,
        ]);

        $this->artisan('orders:expire-pending --minutes=15')
            ->assertSuccessful();

        $this->assertEquals(OrderStatus::EXPIRE, $staleOrder->fresh()->status);
        $this->assertEquals(OrderStatus::PENDING, $freshOrder->fresh()->status);
        $this->assertEquals(12, $this->item->fresh()->stock);
    }
}
