<?php

namespace App\Modules\AccessControl\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class UserResource extends JsonResource
{
    /**
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'name' => $this->name,
            'email' => $this->email,
            'roles' => $this->whenLoaded('roles', fn () => $this->roles->pluck('name')->values()),
            'role' => $this->whenLoaded('roles', fn () => [
                'id' => $this->roles->first()?->id,
                'role_name' => $this->roles->first()?->name,
            ]),
            'direct_permissions' => $this->whenLoaded('permissions', fn () => $this->permissions->pluck('name')->values()),
            'revoked_permissions' => $this->getRevokedPermissionNames(),
            'effective_permissions' => $this->whenLoaded('roles', fn () => $this->getEffectivePermissionNames()),
            'has_custom_permissions' => $this->whenLoaded(
                'permissions',
                fn () => $this->permissions->isNotEmpty() || $this->getRevokedPermissionNames() !== [],
            ),
            'created_at' => $this->created_at?->format('Y-m-d H:i:s'),
            'updated_at' => $this->updated_at?->format('Y-m-d H:i:s'),
        ];
    }
}
