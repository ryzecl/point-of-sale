<?php

namespace App\Modules\AccessControl\Services;

use App\Models\Role;
use App\Models\User;
use Illuminate\Support\Facades\DB;

class UserService
{
    public function createUser(array $data): User
    {
        return DB::transaction(function () use ($data) {
            $role = $data['role'] ?? null;
            $useCustom = (bool) ($data['use_custom_permissions'] ?? false);
            $desiredPermissions = $data['permissions'] ?? [];
            unset($data['role'], $data['role_id'], $data['use_custom_permissions'], $data['permissions']);

            $user = User::create($data);

            if ($role) {
                $user->syncRoles([$role]);
            }

            if ($useCustom) {
                $this->syncCustomPermissions($user, $role, true, $desiredPermissions);
            }

            return $user;
        });
    }

    public function updateUser(User $user, array $data): bool
    {
        return DB::transaction(function () use ($user, $data) {
            $role = $data['role'] ?? null;
            $hasCustomFlag = array_key_exists('use_custom_permissions', $data);
            $useCustom = (bool) ($data['use_custom_permissions'] ?? false);
            $desiredPermissions = $data['permissions'] ?? [];
            unset($data['role'], $data['role_id'], $data['use_custom_permissions'], $data['permissions']);

            if (empty($data['password'])) {
                unset($data['password']);
            }

            $updated = $user->update($data);

            if ($updated && $role) {
                $user->syncRoles([$role]);
            }

            if ($updated && $hasCustomFlag) {
                $this->syncCustomPermissions($user, $role, $useCustom, $desiredPermissions);
            }

            return $updated;
        });
    }

    public function deleteUser(User $user): bool
    {
        return DB::transaction(function () use ($user): bool {
            if ($user->hasRole('super_admin')) {
                $superAdmins = User::role('super_admin')->lockForUpdate()->get(['users.id']);

                if ($superAdmins->count() <= 1) {
                    return false;
                }
            }

            return (bool) $user->delete();
        });
    }

    /**
     * @param  array<int, mixed>  $desiredPermissions
     */
    private function syncCustomPermissions(
        User $user,
        ?string $roleName,
        bool $useCustom,
        array $desiredPermissions,
    ): void {
        $effectiveRoleName = $roleName ?? $user->roles->first()?->name;

        if (! $useCustom || $effectiveRoleName === 'super_admin' || $user->hasRole('super_admin')) {
            $user->syncPermissions([]);
            $user->update(['revoked_permissions' => null]);

            return;
        }

        $roleModel = $effectiveRoleName
            ? Role::query()->where('name', $effectiveRoleName)->with('permissions')->first()
            : null;
        $rolePermissionNames = $roleModel
            ? $roleModel->permissions->pluck('name')->all()
            : [];

        $desired = array_values(array_unique(array_filter($desiredPermissions, 'is_string')));
        $directToGrant = array_values(array_diff($desired, $rolePermissionNames));
        $toRevoke = array_values(array_diff($rolePermissionNames, $desired));

        $user->syncPermissions($directToGrant);
        $user->update(['revoked_permissions' => $toRevoke !== [] ? $toRevoke : null]);
    }
}
