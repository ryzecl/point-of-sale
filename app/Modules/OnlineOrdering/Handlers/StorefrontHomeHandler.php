<?php

namespace App\Modules\OnlineOrdering\Handlers;

use App\Modules\OnlineOrdering\Http\Controllers\Storefront\CatalogController;
use App\Support\Modules\Contracts\HomePageHandler;
use App\Support\Modules\ModuleRegistry;
use Illuminate\Http\Request;
use Inertia\Response;

class StorefrontHomeHandler implements HomePageHandler
{
    public function __construct(
        private readonly ModuleRegistry $modules,
        private readonly CatalogController $storefront,
    ) {}

    public function moduleKey(): string
    {
        return 'online_ordering';
    }

    public function shouldHandle(Request $request): bool
    {
        return $this->modules->getOptionBool('online_ordering', 'take_over_homepage', false);
    }

    public function render(Request $request): Response
    {
        return $this->storefront->renderStorefront($request, '/');
    }
}
