<?php

namespace App\Modules\AccessControl\Http\Controllers;

use App\Enums\PermissionName;
use App\Http\Controllers\Controller;
use App\Models\Role;
use App\Models\User;
use App\Modules\AccessControl\Http\Requests\UserStoreRequest;
use App\Modules\AccessControl\Http\Resources\RoleResource;
use App\Modules\AccessControl\Http\Resources\UserResource;
use App\Modules\AccessControl\Services\UserService;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Spatie\Permission\Models\Permission;

class UserController extends Controller
{
    public function __construct(
        private readonly UserService $userService
    ) {}

    public function index(Request $request)
    {
        $perPage = $request->integer('perPage', 25);
        $filters = $request->only(['search', 'perPage']);

        $query = User::with(['roles.permissions', 'permissions'])
            ->when($filters['search'] ?? null, function ($q, $search) {
                $q->where(function ($sub) use ($search) {
                    $sub->where('name', 'like', "%{$search}%")
                        ->orWhere('email', 'like', "%{$search}%");
                });
            });

        $rolesQuery = Role::with('permissions');

        if (! $request->user()->hasRole('super_admin')) {
            $rolesQuery->where('name', '!=', 'super_admin');
        }

        $permissionsQuery = Permission::query();

        if (! $request->user()->hasRole('super_admin')) {
            $permissionsQuery->whereNotIn('name', [
                PermissionName::SETTING_PAYMENT_MANAGE->value,
                PermissionName::SETTING_MODULES_MANAGE->value,
            ]);
        }

        return Inertia::render('AccessControl::users/Index', [
            'users' => UserResource::collection($query->paginate($perPage)->withQueryString()),
            'roles' => RoleResource::collection($rolesQuery->get()),
            'all_permissions' => $permissionsQuery->pluck('name'),
            'filters' => $filters,
        ]);
    }

    public function store(UserStoreRequest $request)
    {
        if ($request->input('role') === 'super_admin' && ! $request->user()->hasRole('super_admin')) {
            abort(403, 'Only Super Admin can assign the Super Admin role.');
        }

        $this->userService->createUser($request->validated());

        return back()->with('success', 'User created successfully.');
    }

    public function show(User $user)
    {
        return Inertia::render('AccessControl::users/Show', [
            'user' => new UserResource($user->load(['roles.permissions', 'permissions'])),
        ]);
    }

    public function update(UserStoreRequest $request, User $user)
    {
        if ($user->hasRole('super_admin') && ! $request->user()->hasRole('super_admin')) {
            abort(403, 'Cannot modify a Super Admin user.');
        }

        if ($request->input('role') === 'super_admin' && ! $request->user()->hasRole('super_admin')) {
            abort(403, 'Only Super Admin can assign the Super Admin role.');
        }

        $this->userService->updateUser($user, $request->validated());

        return back()->with('success', 'User updated successfully.');
    }

    public function destroy(Request $request, User $user)
    {
        abort_if($request->user()->is($user), 403, 'You cannot delete your own account.');

        if ($user->hasRole('super_admin') && ! $request->user()->hasRole('super_admin')) {
            abort(403, 'Cannot delete a Super Admin user.');
        }

        if (! $this->userService->deleteUser($user)) {
            abort(403, 'The last Super Admin account cannot be deleted.');
        }

        return back()->with('success', 'User deleted successfully.');
    }
}
