<?php

namespace App\Modules\OnlineOrdering\Http\Controllers\Storefront;

use App\Contracts\AppSettingsStore;
use App\Contracts\CatalogGateway;
use App\DTOs\Catalog\CatalogCategoryData;
use App\DTOs\Catalog\CatalogItemData;
use App\Http\Controllers\Controller;
use App\Modules\OnlineOrdering\Services\TableTokenService;
use Inertia\Inertia;
use Inertia\Response;

class TableMenuController extends Controller
{
    public function __construct(
        private readonly TableTokenService $tokens,
        private readonly CatalogGateway $catalog,
        private readonly AppSettingsStore $settings,
    ) {}

    public function show(string $token): Response
    {
        $table = $this->tokens->resolveValidToken($token);

        return Inertia::render('OnlineOrdering::public/table-menu/Index', [
            'tokenValid' => $table !== null,
            'token' => $table?->token ?? $token,
            'tableNumber' => $table?->table_number,
            'items' => $table !== null
                ? array_map(static fn (CatalogItemData $item): array => $item->toArray(), $this->catalog->listActiveItems())
                : [],
            'categories' => $table !== null
                ? array_map(static fn (CatalogCategoryData $category): array => $category->toArray(), $this->catalog->listCategories())
                : [],
            'taxSettings' => $this->settings->getTaxAndOrderSettings(),
        ]);
    }
}
