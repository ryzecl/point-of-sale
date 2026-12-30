<?php

namespace App\Modules\OnlineOrdering\Http\Controllers\Storefront;

use App\Contracts\AppSettingsStore;
use App\Contracts\CatalogGateway;
use App\DTOs\Catalog\CatalogCategoryData;
use App\Http\Controllers\Controller;
use App\Modules\OnlineOrdering\Services\PublicOrderingSettings;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class CatalogController extends Controller
{
    public function __construct(
        private readonly CatalogGateway $catalog,
        private readonly AppSettingsStore $settings,
        private readonly PublicOrderingSettings $ordering,
    ) {}

    public function index(Request $request): Response
    {
        return $this->renderStorefront($request, '/menu');
    }

    public function renderStorefront(Request $request, string $basePath): Response
    {
        $filters = $request->only(['search', 'category_id', 'min_price', 'max_price', 'stock_status', 'perPage']);
        $perPage = min(48, max(8, $request->integer('perPage', 12)));

        return Inertia::render('OnlineOrdering::public/catalog/Index', [
            'basePath' => $basePath,
            'items' => $this->catalog->paginateActiveItems($filters, $perPage)->toArray(),
            'categories' => array_map(
                static fn (CatalogCategoryData $category): array => $category->toArray(),
                $this->catalog->listCategories(),
            ),
            'filters' => $filters,
            'taxSettings' => $this->settings->getTaxAndOrderSettings(),
            'checkoutAllowed' => $this->ordering->allowsOpenCheckout(),
        ]);
    }
}
