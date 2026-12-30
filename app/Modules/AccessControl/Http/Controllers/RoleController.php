<?php

namespace App\Modules\AccessControl\Http\Controllers;

use App\Enums\PermissionName;
use App\Http\Controllers\Controller;
use App\Models\Role;
use App\Modules\AccessControl\Http\Requests\RoleStoreRequest;
use App\Modules\AccessControl\Http\Resources\RoleResource;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Inertia\Inertia;
use Spatie\Permission\Models\Permission;

class RoleController extends Controller
{
    public function index(Request $request)
    {
        $perPage = $request->integer('perPage', 25);
        $filters = $request->only(['search', 'perPage']);

        $query = Role::with('permissions')
            ->when($filters['search'] ?? null, fn ($q, $search) => $q->where('name', 'like', "%{$search}%"));

        if (! $request->user()->hasRole('super_admin')) {
            $query->where('name', '!=', 'super_admin');
        }

        $permissionsQuery = Permission::query();

        if (! $request->user()->hasRole('super_admin')) {
            $permissionsQuery->whereNotIn('name', [
                PermissionName::SETTING_PAYMENT_MANAGE->value,
                PermissionName::SETTING_MODULES_MANAGE->value,
            ]);
        }

        return Inertia::render('AccessControl::roles/Index', [
            'roles' => RoleResource::collection($query->paginate($perPage)->withQueryString()),
            'all_permissions' => $permissionsQuery->pluck('name'),
            'filters' => $filters,
        ]);
    }

    public function store(RoleStoreRequest $request)
    {
        $validated = $request->validated();

        DB::transaction(function () use ($validated) {
            $role = Role::create(['name' => $validated['role_name']]);

            if (! empty($validated['permissions'])) {
                $role->syncPermissions($validated['permissions']);
            }
        });

        return back()->with('success', 'Role created successfully.');
    }

    public function update(RoleStoreRequest $request, Role $role)
    {
        if ($role->name === 'super_admin') {
            abort(403, 'Super Admin role cannot be modified.');
        }

        $validated = $request->validated();

        DB::transaction(function () use ($role, $validated) {
            $role->update(['name' => $validated['role_name']]);

            if (array_key_exists('permissions', $validated)) {
                $role->syncPermissions($validated['permissions'] ?? []);
            }
        });

        return back()->with('success', 'Role updated successfully.');
    }

    public function destroy(Role $role)
    {
        if ($role->name === 'super_admin') {
            abort(403, 'Super Admin role cannot be deleted.');
        }

        $role->delete();

        return back()->with('success', 'Role deleted successfully.');
    }
}
