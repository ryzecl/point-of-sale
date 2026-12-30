<?php

namespace App\Modules\Catalog\Tests;

use App\Enums\PermissionName;
use App\Models\Role;
use App\Models\User;
use App\Modules\Catalog\Models\Item;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use Spatie\Permission\Models\Permission;
use Tests\TestCase;

class ItemFilterStatsTest extends TestCase
{
    use RefreshDatabase;

    private User $admin;

    protected function setUp(): void
    {
        parent::setUp();

        Permission::firstOrCreate(['name' => PermissionName::ITEM_VIEW->value]);
        $role = Role::firstOrCreate(['name' => 'admin']);
        $role->givePermissionTo(PermissionName::ITEM_VIEW->value);

        $this->admin = User::factory()->create();
        $this->admin->assignRole($role);

        DB::table('categories')->insert([
            ['id' => 1, 'cat_name' => 'drink', 'created_at' => now(), 'updated_at' => now()],
        ]);

        // Active & healthy stock
        Item::factory()->create(['category_id' => 1, 'is_active' => true, 'stock' => 20, 'min_stock' => 5]);
        // Active & low stock (stock > 0 && stock <= min_stock)
        Item::factory()->create(['category_id' => 1, 'is_active' => true, 'stock' => 3, 'min_stock' => 5]);
        // Active & out of stock (must NOT count as low_stock)
        Item::factory()->create(['category_id' => 1, 'is_active' => true, 'stock' => 0, 'min_stock' => 5]);
        // Inactive & healthy stock
        Item::factory()->create(['category_id' => 1, 'is_active' => false, 'stock' => 10, 'min_stock' => 5]);
    }

    public function test_item_stats_stay_faceted_and_separate_low_stock_from_out_of_stock(): void
    {
        $this->actingAs($this->admin)
            ->get('/items?stock_status=low_stock')
            ->assertOk()
            ->assertInertia(fn ($page) => $page
                ->where('stats.total', 4)
                ->where('stats.active', 3)
                ->where('stats.inactive', 1)
                ->where('stats.low_stock', 1)
                ->where('stats.out_of_stock', 1)
                ->has('items.data', 1)
            );
    }

    public function test_blank_is_active_filter_does_not_filter_out_items(): void
    {
        $this->actingAs($this->admin)
            ->get('/items?is_active=')
            ->assertOk()
            ->assertInertia(fn ($page) => $page
                ->has('items.data', 4)
            );
    }
}
