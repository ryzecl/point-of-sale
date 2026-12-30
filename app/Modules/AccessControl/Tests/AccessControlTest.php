<?php

namespace App\Modules\AccessControl\Tests;

use App\Enums\PermissionName;
use App\Models\Role;
use App\Models\User;
use App\Modules\Order\Models\Order;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Spatie\Permission\Models\Permission;
use Tests\TestCase;

class AccessControlTest extends TestCase
{
    use RefreshDatabase;

    public function test_soft_deleting_a_staff_user_preserves_historical_orders(): void
    {
        $deletePermission = Permission::firstOrCreate(['name' => PermissionName::USER_DELETE->value]);
        $adminRole = Role::firstOrCreate(['name' => 'admin']);
        $adminRole->givePermissionTo($deletePermission);
        $admin = User::factory()->create();
        $admin->assignRole($adminRole);
        $admin->givePermissionTo($deletePermission);
        $cashier = User::factory()->create();
        $cashier->assignRole(Role::firstOrCreate(['name' => 'cashier']));
        $this->assertTrue($admin->hasPermissionTo(PermissionName::USER_DELETE->value));
        $this->assertFalse($cashier->hasRole('super_admin'));

        $order = Order::create([
            'order_code' => 'TRX-DELETE-USER-001',
            'customer_name' => 'Historical Customer',
            'user_id' => $cashier->id,
            'subtotal' => 10000,
            'tax' => 1000,
            'grand_total' => 11000,
            'status' => 'settlement',
            'table_number' => 1,
            'payment_method' => 'cash',
            'payment_amount' => 11000,
            'change_amount' => 0,
            'discount' => 0,
        ]);

        $this->assertTrue(app(\App\Modules\AccessControl\Services\UserService::class)->deleteUser($cashier));

        $this->assertSoftDeleted('users', ['id' => $cashier->id]);
        $this->assertDatabaseHas('orders', ['id' => $order->id, 'user_id' => $cashier->id]);
        $this->assertSame($cashier->id, $order->fresh()->user?->id);
    }

    public function test_super_admin_cannot_delete_themselves_or_the_last_super_admin(): void
    {
        Permission::firstOrCreate(['name' => PermissionName::USER_DELETE->value]);
        $superAdminRole = Role::firstOrCreate(['name' => 'super_admin']);
        $superAdmin = User::factory()->create();
        $superAdmin->assignRole($superAdminRole);

        $this->actingAs($superAdmin)
            ->delete(route('users.destroy', $superAdmin))
            ->assertForbidden();

        $this->assertFalse(app(\App\Modules\AccessControl\Services\UserService::class)->deleteUser($superAdmin));

        $this->assertNotSoftDeleted('users', ['id' => $superAdmin->id]);
    }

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

    public function test_user_can_have_partial_role_permissions_revoked_and_enforced_by_gate_and_inertia(): void
    {
        foreach ([
            PermissionName::ITEM_VIEW->value,
            PermissionName::REPORT_VIEW->value,
            PermissionName::USER_VIEW->value,
            PermissionName::USER_CREATE->value,
            PermissionName::USER_UPDATE->value,
        ] as $permissionName) {
            Permission::firstOrCreate(['name' => $permissionName]);
        }

        $adminRole = Role::firstOrCreate(['name' => 'admin']);
        $adminRole->givePermissionTo([
            PermissionName::ITEM_VIEW->value,
            PermissionName::REPORT_VIEW->value,
            PermissionName::USER_VIEW->value,
            PermissionName::USER_CREATE->value,
            PermissionName::USER_UPDATE->value,
        ]);

        $manager = User::factory()->create();
        $manager->assignRole($adminRole);

        $targetUser = User::factory()->create();
        $targetUser->assignRole($adminRole);

        $this->actingAs($manager)
            ->put(route('users.update', $targetUser), [
                'name' => $targetUser->name,
                'email' => $targetUser->email,
                'role' => 'admin',
                'use_custom_permissions' => true,
                'permissions' => [
                    PermissionName::ITEM_VIEW->value,
                    PermissionName::USER_VIEW->value,
                ],
            ])
            ->assertRedirect();

        $targetUser->refresh();
        $this->assertEqualsCanonicalizing(
            [PermissionName::REPORT_VIEW->value, PermissionName::USER_CREATE->value, PermissionName::USER_UPDATE->value],
            $targetUser->getRevokedPermissionNames(),
        );
        $this->assertEqualsCanonicalizing(
            [PermissionName::ITEM_VIEW->value, PermissionName::USER_VIEW->value],
            $targetUser->getEffectivePermissionNames(),
        );

        // Allowed permission still works.
        $this->actingAs($targetUser)->get(route('items.index'))->assertOk();

        // Revoked permissions are blocked at route middleware level (403) and omitted from Inertia auth.permissions.
        $this->actingAs($targetUser)->get(route('reports.sales'))->assertForbidden();
        $this->actingAs($targetUser)->post(route('users.store'), [
            'name' => 'Blocked User',
            'email' => 'blocked@example.com',
            'password' => 'password123',
            'role' => 'admin',
        ])->assertForbidden();

        $this->actingAs($targetUser)
            ->get(route('items.index'))
            ->assertInertia(fn ($page) => $page
                ->where('auth.permissions', fn ($perms): bool => collect($perms)->contains(PermissionName::ITEM_VIEW->value)
                    && ! collect($perms)->contains(PermissionName::REPORT_VIEW->value)
                    && ! collect($perms)->contains(PermissionName::USER_CREATE->value))
            );
    }

    public function test_user_can_receive_extra_direct_permission_and_reset_to_role_defaults(): void
    {
        foreach ([
            PermissionName::POS_ACCESS->value,
            PermissionName::DISCOUNT_MANAGE->value,
            PermissionName::USER_UPDATE->value,
            PermissionName::USER_VIEW->value,
        ] as $permissionName) {
            Permission::firstOrCreate(['name' => $permissionName]);
        }

        $cashierRole = Role::firstOrCreate(['name' => 'cashier']);
        $cashierRole->givePermissionTo([PermissionName::POS_ACCESS->value]);

        $superAdminRole = Role::firstOrCreate(['name' => 'super_admin']);
        $superAdmin = User::factory()->create();
        $superAdmin->assignRole($superAdminRole);

        $cashier = User::factory()->create();
        $cashier->assignRole($cashierRole);

        // Grant extra discount.manage permission beyond cashier role.
        $this->actingAs($superAdmin)
            ->put(route('users.update', $cashier), [
                'name' => $cashier->name,
                'email' => $cashier->email,
                'role' => 'cashier',
                'use_custom_permissions' => true,
                'permissions' => [
                    PermissionName::POS_ACCESS->value,
                    PermissionName::DISCOUNT_MANAGE->value,
                ],
            ])
            ->assertRedirect();

        $cashier->refresh();
        $this->assertSame([], $cashier->getRevokedPermissionNames());
        $this->assertTrue($cashier->hasDirectPermission(PermissionName::DISCOUNT_MANAGE->value));
        $this->actingAs($cashier)->get(route('discounts.index'))->assertOk();

        // Reset back to base role defaults clears direct grants and revoked list.
        $this->actingAs($superAdmin)
            ->put(route('users.update', $cashier), [
                'name' => $cashier->name,
                'email' => $cashier->email,
                'role' => 'cashier',
                'use_custom_permissions' => false,
                'permissions' => [],
            ])
            ->assertRedirect();

        $cashier->refresh();
        $this->assertFalse($cashier->hasDirectPermission(PermissionName::DISCOUNT_MANAGE->value));
        $this->assertSame([], $cashier->getRevokedPermissionNames());
        $this->actingAs($cashier)->get(route('discounts.index'))->assertForbidden();
    }

    public function test_non_super_admin_cannot_grant_sensitive_permissions_directly_to_user(): void
    {
        foreach ([
            PermissionName::USER_VIEW->value,
            PermissionName::USER_CREATE->value,
            PermissionName::USER_UPDATE->value,
            PermissionName::SETTING_PAYMENT_MANAGE->value,
            PermissionName::SETTING_MODULES_MANAGE->value,
        ] as $permissionName) {
            Permission::firstOrCreate(['name' => $permissionName]);
        }

        $adminRole = Role::firstOrCreate(['name' => 'admin']);
        $adminRole->givePermissionTo([
            PermissionName::USER_VIEW->value,
            PermissionName::USER_CREATE->value,
            PermissionName::USER_UPDATE->value,
        ]);

        $admin = User::factory()->create();
        $admin->assignRole($adminRole);

        $this->actingAs($admin)
            ->post(route('users.store'), [
                'name' => 'Escalation Attempt',
                'email' => 'escalate@example.com',
                'password' => 'password123',
                'role' => 'admin',
                'use_custom_permissions' => true,
                'permissions' => [PermissionName::SETTING_PAYMENT_MANAGE->value],
            ])
            ->assertSessionHasErrors('permissions.0');
    }

    public function test_super_admin_is_never_blocked_by_revoked_permissions(): void
    {
        Permission::firstOrCreate(['name' => PermissionName::USER_VIEW->value]);
        $superAdminRole = Role::firstOrCreate(['name' => 'super_admin']);

        $superAdmin = User::factory()->create([
            'revoked_permissions' => [PermissionName::USER_VIEW->value],
        ]);
        $superAdmin->assignRole($superAdminRole);

        $this->assertFalse($superAdmin->isPermissionRevoked(PermissionName::USER_VIEW->value));
        $this->actingAs($superAdmin)->get(route('users.index'))->assertOk();
    }
}
