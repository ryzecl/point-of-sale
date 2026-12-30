<?php

namespace App\Modules\AccessControl\Tests;

use App\Enums\PermissionName;
use App\Models\Role;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Spatie\Permission\Models\Permission;
use Tests\TestCase;

class AccessControlTest extends TestCase
{
    use RefreshDatabase;

    public function test_admin_does_not_receive_super_admin_only_permissions_in_roles_index(): void
    {
        foreach ([
            PermissionName::ROLE_VIEW->value,
            PermissionName::USER_VIEW->value,
            PermissionName::SETTING_STORE_MANAGE->value,
            PermissionName::SETTING_PAYMENT_MANAGE->value,
            PermissionName::SETTING_MODULES_MANAGE->value,
        ] as $permissionName) {
            Permission::firstOrCreate(['name' => $permissionName]);
        }

        $adminRole = Role::firstOrCreate(['name' => 'admin']);
        $adminRole->givePermissionTo([
            PermissionName::ROLE_VIEW->value,
            PermissionName::USER_VIEW->value,
        ]);

        $superAdminRole = Role::firstOrCreate(['name' => 'super_admin']);

        $admin = User::factory()->create();
        $admin->assignRole($adminRole);

        $this->actingAs($admin)
            ->get(route('roles.index'))
            ->assertOk()
            ->assertInertia(fn ($page) => $page
                ->component('AccessControl::roles/Index')
                ->where('all_permissions', fn ($permissions): bool => ! collect($permissions)->contains(PermissionName::SETTING_PAYMENT_MANAGE->value)
                    && ! collect($permissions)->contains(PermissionName::SETTING_MODULES_MANAGE->value))
            );

        $this->actingAs($admin)
            ->get(route('users.index'))
            ->assertOk()
            ->assertInertia(fn ($page) => $page->component('AccessControl::users/Index'));

        $this->assertNotNull($superAdminRole);
    }

    public function test_super_admin_role_cannot_be_deleted(): void
    {
        Permission::firstOrCreate(['name' => PermissionName::ROLE_DELETE->value]);
        $superAdminRole = Role::firstOrCreate(['name' => 'super_admin']);

        $superAdmin = User::factory()->create();
        $superAdmin->assignRole($superAdminRole);

        $this->actingAs($superAdmin)
            ->delete(route('roles.destroy', $superAdminRole))
            ->assertForbidden();
    }
}
