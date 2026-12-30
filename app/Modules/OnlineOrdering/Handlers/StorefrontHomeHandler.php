<?php

namespace App\Modules\OnlineOrdering\Handlers;

use App\Modules\OnlineOrdering\Http\Controllers\PublicStorefrontController;
use App\Support\Modules\Contracts\HomePageHandler;
use App\Support\Modules\ModuleRegistry;
use Illuminate\Http\Request;
use Inertia\Response;

class StorefrontHomeHandler implements HomePageHandler
{
    public function __construct(
        private readonly ModuleRegistry $modules,
        private readonly PublicStorefrontController $storefront,
    ) {}

    public function moduleKey(): string
    {
        return 'online_ordering';
    }

    public function shouldHandle(Request $request): bool
    {
        return $this->modules->getOptionBool('online_ordering', 'take_over_homepage', true);
    }

    public function render(Request $request): Response
    {
        return $this->storefront->renderStorefront($request, '/');
    }
}
