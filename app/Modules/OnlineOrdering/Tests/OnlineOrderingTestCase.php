<?php

namespace App\Modules\OnlineOrdering\Tests;

use App\Enums\PermissionName;
use App\Models\Role;
use App\Models\User;
use App\Modules\Catalog\Models\Item;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use Spatie\Permission\Models\Permission;
use Tests\TestCase;

abstract class OnlineOrderingTestCase extends TestCase
{
    use RefreshDatabase;

    protected User $cashier;

    protected Item $item;

    protected function setUp(): void
    {
        parent::setUp();

        $permission = Permission::firstOrCreate(['name' => PermissionName::POS_ACCESS->value]);
        $cashierRole = Role::firstOrCreate(['name' => 'cashier']);
        $cashierRole->givePermissionTo($permission);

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
}
