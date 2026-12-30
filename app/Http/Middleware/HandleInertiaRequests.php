<?php

namespace App\Http\Middleware;

use App\Contracts\AppSettingsStore;
use App\Enums\PermissionName;
use App\Support\Modules\MenuRegistry;
use App\Support\Modules\ModuleRegistry;
use Illuminate\Http\Request;
use Inertia\Middleware;

class HandleInertiaRequests extends Middleware
{
    /**
     * The root template that's loaded on the first page visit.
     *
     * @var string
     */
    protected $rootView = 'app';

    public function __construct(
        private readonly AppSettingsStore $settings,
        private readonly ModuleRegistry $modules,
        private readonly MenuRegistry $menuRegistry,
    ) {}

    public function version(Request $request): ?string
    {
        return parent::version($request);
    }

    /**
     * @return array<string, mixed>
     */
    public function share(Request $request): array
    {
        $user = $request->user();
        $publicSettings = $this->settings->getPublicSettings();
        $publicSettings['modules'] = $this->modules->getEnabledMap();

        return [
            ...parent::share($request),
            'name' => $publicSettings['store']['name'],
            'appSettings' => $publicSettings,
            'navigation' => $this->menuRegistry->forUser($user),
            'auth' => [
                'user' => $user,
                'roles' => $user ? $user->getRoleNames()->toArray() : [],
                'permissions' => $user
                    ? ($user->hasRole('super_admin')
                        ? array_map(fn (PermissionName $permission) => $permission->value, PermissionName::cases())
                        : $user->getAllPermissions()->pluck('name')->toArray())
                    : [],
            ],
            'sidebarOpen' => ! $request->hasCookie('sidebar_state') || $request->cookie('sidebar_state') === 'true',
            'flash' => [
                'success' => $request->session()->get('success'),
                'error' => $request->session()->get('error'),
                'warning' => $request->session()->get('warning'),
                'orderSuccess' => $request->session()->get('orderSuccess'),
                'paymentTestResult' => $request->session()->get('paymentTestResult'),
            ],
        ];
    }
}
