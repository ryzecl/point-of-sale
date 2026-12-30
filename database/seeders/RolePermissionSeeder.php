<?php

namespace Database\Seeders;

use App\Enums\PermissionName;
use App\Models\Role;
use App\Models\User;
use Illuminate\Database\Seeder;
use Spatie\Permission\Models\Permission;
use Spatie\Permission\PermissionRegistrar;

class RolePermissionSeeder extends Seeder
{
    public function run(): void
    {
        app()[PermissionRegistrar::class]->forgetCachedPermissions();

        foreach (PermissionName::cases() as $permission) {
            Permission::firstOrCreate(['name' => $permission->value]);
        }

        $superAdmin = Role::firstOrCreate(['name' => 'super_admin']);
        $admin = Role::firstOrCreate(['name' => 'admin']);
        $cashier = Role::firstOrCreate(['name' => 'cashier']);
        $chef = Role::firstOrCreate(['name' => 'chef']);
        Role::firstOrCreate(['name' => 'internship']);
        Role::firstOrCreate(['name' => 'customer']);

        $admin->syncPermissions([
            PermissionName::DASHBOARD_VIEW->value,
            PermissionName::POS_ACCESS->value,
            PermissionName::ORDER_ACCESS->value,
            PermissionName::CASH_SHIFT_VIEW->value,
            PermissionName::CASH_SHIFT_OPEN->value,
            PermissionName::CASH_SHIFT_CLOSE->value,
            PermissionName::CASH_MOVEMENT_MANAGE->value,
            PermissionName::USER_VIEW->value,
            PermissionName::USER_CREATE->value,
            PermissionName::USER_UPDATE->value,
            PermissionName::ROLE_VIEW->value,
            PermissionName::ROLE_CREATE->value,
            PermissionName::ROLE_UPDATE->value,
            PermissionName::CATEGORY_VIEW->value,
            PermissionName::CATEGORY_CREATE->value,
            PermissionName::CATEGORY_UPDATE->value,
            PermissionName::ITEM_VIEW->value,
            PermissionName::ITEM_CREATE->value,
            PermissionName::ITEM_UPDATE->value,
            PermissionName::REPORT_VIEW->value,
            PermissionName::DISCOUNT_MANAGE->value,
            PermissionName::SETTING_STORE_MANAGE->value,
        ]);

        $cashier->syncPermissions([
            PermissionName::DASHBOARD_VIEW->value,
            PermissionName::POS_ACCESS->value,
            PermissionName::ORDER_ACCESS->value,
            PermissionName::CASH_SHIFT_VIEW->value,
            PermissionName::CASH_SHIFT_OPEN->value,
            PermissionName::CASH_SHIFT_CLOSE->value,
            PermissionName::CASH_MOVEMENT_MANAGE->value,
            PermissionName::REPORT_VIEW->value,
        ]);

        $chef->syncPermissions([
            PermissionName::DASHBOARD_VIEW->value,
            PermissionName::ORDER_ACCESS->value,
        ]);

        $roleAssignments = [
            config('user.superadmin.email') => $superAdmin,
            config('user.admin.email') => $admin,
            'cashier@gmail.com' => $cashier,
            'chef@gmail.com' => $chef,
        ];

        foreach ($roleAssignments as $email => $role) {
            $user = User::where('email', $email)->first();

            if ($user) {
                $user->syncRoles([$role]);
            }
        }
    }
}
