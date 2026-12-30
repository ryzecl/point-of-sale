<?php

use App\Enums\PermissionName;
use Illuminate\Database\Migrations\Migration;
use Spatie\Permission\Models\Permission;
use Spatie\Permission\Models\Role;
use Spatie\Permission\PermissionRegistrar;

return new class extends Migration
{
    private const PERMISSIONS = [
        PermissionName::CASH_SHIFT_VIEW,
        PermissionName::CASH_SHIFT_OPEN,
        PermissionName::CASH_SHIFT_CLOSE,
        PermissionName::CASH_MOVEMENT_MANAGE,
    ];

    public function up(): void
    {
        app(PermissionRegistrar::class)->forgetCachedPermissions();

        foreach (self::PERMISSIONS as $permissionName) {
            $permission = Permission::firstOrCreate([
                'name' => $permissionName->value,
                'guard_name' => 'web',
            ]);

            Role::query()
                ->whereIn('name', ['admin', 'cashier'])
                ->where('guard_name', 'web')
                ->get()
                ->each(static fn (Role $role) => $role->givePermissionTo($permission));
        }

        app(PermissionRegistrar::class)->forgetCachedPermissions();
    }

    public function down(): void
    {
        foreach (self::PERMISSIONS as $permissionName) {
            Permission::query()
                ->where('name', $permissionName->value)
                ->where('guard_name', 'web')
                ->delete();
        }

        app(PermissionRegistrar::class)->forgetCachedPermissions();
    }
};
