<?php

namespace App\Models;

use App\Enums\PermissionName;
use BackedEnum;
use Database\Factories\UserFactory;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Attributes\Hidden;
use Illuminate\Database\Eloquent\Casts\Attribute;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\SoftDeletes;
use Illuminate\Foundation\Auth\User as Authenticatable;
use Illuminate\Notifications\Notifiable;
use Laravel\Fortify\TwoFactorAuthenticatable;
use Spatie\Permission\Traits\HasRoles;

#[Fillable(['name', 'email', 'password', 'revoked_permissions'])]
#[Hidden(['password', 'two_factor_secret', 'two_factor_recovery_codes', 'remember_token'])]
class User extends Authenticatable
{
    /** @use HasFactory<UserFactory> */
    use HasFactory, HasRoles {
        hasPermissionTo as protected spatieHasPermissionTo;
    }

    use Notifiable, SoftDeletes, TwoFactorAuthenticatable;

    protected function casts(): array
    {
        return [
            'email_verified_at' => 'datetime',
            'password' => 'hashed',
            'two_factor_confirmed_at' => 'datetime',
            'revoked_permissions' => 'array',
        ];
    }

    /**
     * @return list<string>
     */
    public function getRevokedPermissionNames(): array
    {
        $raw = $this->revoked_permissions;

        if (! is_array($raw)) {
            return [];
        }

        return array_values(array_unique(array_filter(
            $raw,
            static fn ($value): bool => is_string($value) && $value !== '',
        )));
    }

    public function isPermissionRevoked(string $permission): bool
    {
        if ($this->hasRole('super_admin')) {
            return false;
        }

        return in_array($permission, $this->getRevokedPermissionNames(), true);
    }

    public function hasPermissionTo($permission, ?string $guardName = null): bool
    {
        if ($this->hasRole('super_admin')) {
            return true;
        }

        $permissionName = $permission instanceof BackedEnum
            ? (string) $permission->value
            : (is_string($permission) ? $permission : (string) ($permission->name ?? ''));

        if ($permissionName !== '' && $this->isPermissionRevoked($permissionName)) {
            return false;
        }

        return $this->spatieHasPermissionTo($permission, $guardName);
    }

    /**
     * Effective permissions = (role permissions + direct permissions) - revoked permissions.
     *
     * @return list<string>
     */
    public function getEffectivePermissionNames(): array
    {
        if ($this->hasRole('super_admin')) {
            return array_map(
                static fn (PermissionName $permission): string => $permission->value,
                PermissionName::cases(),
            );
        }

        $all = $this->getAllPermissions()->pluck('name')->all();

        return array_values(array_diff($all, $this->getRevokedPermissionNames()));
    }

    protected function name(): Attribute
    {
        return Attribute::make(
            set: fn (string $value) => ucwords(strtolower($value)),
        );
    }

    protected function email(): Attribute
    {
        return Attribute::make(
            set: fn (string $value) => strtolower($value),
        );
    }
}
