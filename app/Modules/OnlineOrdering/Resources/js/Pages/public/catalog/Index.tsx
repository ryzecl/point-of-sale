import { Head, router, usePage } from '@inertiajs/react';
import { Search, X } from 'lucide-react';
import { ActiveFilterChips } from '@/components/active-filter-chips';
import {
    buildItemFilterChips,
    ItemFiltersBar,
} from '@/components/item-filters-bar';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useFilter } from '@/hooks/use-filter';
import type {
    Category,
    Item,
    PublicAppSettings,
    TaxOrderSettings,
} from '@/types';
import { CartSummary } from '../../../Components/CartSummary';
import { CategoryTabs } from '../../../Components/CategoryTabs';
import { PublicCatalogGrid } from '../../../Components/PublicCatalogGrid';
import { usePublicCart } from '../../../Hooks/use-public-cart';
import StorefrontLayout from '../../../Layouts/StorefrontLayout';

interface CatalogProps {
    basePath: string;
    items: {
        data: Item[];
        meta: {
            current_page: number;
            last_page: number;
        };
    };
    categories: { data: Category[] } | Category[];
    filters?: {
        search?: string;
        category_id?: string;
        min_price?: string;
        max_price?: string;
        stock_status?: string;
        perPage?: string;
    };
    taxSettings: TaxOrderSettings;
    checkoutAllowed: boolean;
}

export default function Catalog({
    basePath,
    items,
    categories,
    filters = {},
    taxSettings,
    checkoutAllowed,
}: CatalogProps) {
    const { appSettings } = usePage<{ appSettings?: PublicAppSettings }>()
        .props;
    const categoryList = Array.isArray(categories)
        ? categories
        : categories.data;
    const { search, setSearch, applyFilters, handleReset } = useFilter({
        routeName: basePath,
        initialFilters: filters,
    });
    const {
        cart,
        cartCount,
        cartMap,
        checkoutUrl,
        addToCart,
        decrementItem,
        removeItem,
        subtotal,
    } = usePublicCart(taxSettings.tax_rate_decimal);

    const handlePageChange = (page: number) => {
        router.get(
            basePath,
            { ...filters, page },
            { preserveState: true, replace: true, preserveScroll: true },
        );
    };

    return (
        <StorefrontLayout
            subtitle={checkoutAllowed ? 'Online Storefront' : 'Menu Preview'}
            menuUrl={basePath}
            cartCount={cartCount}
            checkoutUrl={
                checkoutAllowed && cart.length > 0 ? checkoutUrl : undefined
            }
        >
            <Head title={checkoutAllowed ? 'Order Menu' : 'Menu Preview'} />
            <main className="mx-auto grid w-full max-w-6xl gap-6 px-4 py-6 sm:px-6 lg:grid-cols-12">
                <section
                    className={`min-w-0 space-y-4 ${checkoutAllowed ? 'lg:col-span-8' : 'lg:col-span-12'}`}
                >
                    <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                        <div>
                            <h1 className="font-heading text-2xl font-bold tracking-tight">
                                Menu
                            </h1>
                            {appSettings?.store.address && (
                                <p className="text-sm text-muted-foreground">
                                    {appSettings.store.address}
                                </p>
                            )}
                        </div>

                        <div className="flex flex-wrap items-center gap-2">
                            <div className="relative w-full sm:w-60">
                                <Search
                                    className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
                                    aria-hidden="true"
                                />
                                <Input
                                    aria-label="Search menu"
                                    value={search}
                                    onChange={(event) =>
                                        setSearch(event.target.value)
                                    }
                                    placeholder="Search menu…"
                                    className="min-h-11 pr-11 pl-9 text-base md:text-sm"
                                />
                                {search && (
                                    <Button
                                        type="button"
                                        variant="ghost"
                                        size="icon"
                                        onClick={() => setSearch('')}
                                        aria-label="Clear search"
                                        className="absolute top-0 right-0 size-11"
                                    >
                                        <X
                                            className="size-4"
                                            aria-hidden="true"
                                        />
                                    </Button>
                                )}
                            </div>

                            <ItemFiltersBar
                                categories={categoryList}
                                filters={filters}
                                onFilter={applyFilters}
                                onReset={handleReset}
                                hideCategory
                            />
                        </div>
                    </div>

                    {!checkoutAllowed && (
                        <p className="rounded-lg border border-border bg-muted p-4 text-sm text-zinc-600 dark:text-zinc-300">
                            Scan your table’s QR code in the store to place an
                            order.
                        </p>
                    )}

                    <ActiveFilterChips
                        chips={buildItemFilterChips(
                            filters,
                            categoryList,
                            applyFilters,
                            { skipCategory: true },
                        )}
                        onResetAll={handleReset}
                    />

                    <CategoryTabs
                        categories={categoryList}
                        selected={
                            filters.category_id
                                ? String(filters.category_id)
                                : undefined
                        }
                        onSelect={(category_id) =>
                            applyFilters({ category_id })
                        }
                    />

                    <PublicCatalogGrid
                        items={items.data}
                        cartMap={cartMap}
                        onAdd={addToCart}
                        onDecrement={decrementItem}
                        onResetFilters={handleReset}
                        readOnly={!checkoutAllowed}
                    />

                    {items.meta.last_page > 1 && (
                        <nav
                            aria-label="Menu pages"
                            className="flex flex-wrap items-center justify-between gap-2 border-t border-border pt-4"
                        >
                            <p className="font-mono text-xs text-muted-foreground tabular-nums">
                                Page {items.meta.current_page} of{' '}
                                {items.meta.last_page}
                            </p>
                            <div className="flex gap-2">
                                <Button
                                    type="button"
                                    variant="outline"
                                    className="min-h-11"
                                    disabled={items.meta.current_page <= 1}
                                    onClick={() =>
                                        handlePageChange(
                                            items.meta.current_page - 1,
                                        )
                                    }
                                >
                                    Previous
                                </Button>
                                <Button
                                    type="button"
                                    variant="outline"
                                    className="min-h-11"
                                    disabled={
                                        items.meta.current_page >=
                                        items.meta.last_page
                                    }
                                    onClick={() =>
                                        handlePageChange(
                                            items.meta.current_page + 1,
                                        )
                                    }
                                >
                                    Next
                                </Button>
                            </div>
                        </nav>
                    )}
                </section>

                {checkoutAllowed && (
                    <div className="min-w-0 lg:col-span-4">
                        <CartSummary
                            cart={cart}
                            subtotal={subtotal}
                            checkoutUrl={checkoutUrl}
                            onRemove={removeItem}
                        />
                    </div>
                )}
            </main>
        </StorefrontLayout>
    );
}
