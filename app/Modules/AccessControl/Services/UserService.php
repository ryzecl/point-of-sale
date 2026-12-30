<?php

namespace App\Modules\AccessControl\Services;

use App\Models\User;
use Illuminate\Support\Facades\DB;

class UserService
{
    public function createUser(array $data): User
    {
        return DB::transaction(function () use ($data) {
            $role = $data['role'] ?? null;
            unset($data['role'], $data['role_id']);

            $user = User::create($data);

            if ($role) {
                $user->syncRoles($role);
            }

            return $user;
        });
    }

    public function updateUser(User $user, array $data): bool
    {
        return DB::transaction(function () use ($user, $data) {
            $role = $data['role'] ?? null;
            unset($data['role'], $data['role_id']);

            if (empty($data['password'])) {
                unset($data['password']);
            }

            $updated = $user->update($data);

            if ($updated && $role) {
                $user->syncRoles($role);
            }

            return $updated;
        });
    }

    public function deleteUser(User $user): bool
    {
        return (bool) $user->delete();
    }
}
