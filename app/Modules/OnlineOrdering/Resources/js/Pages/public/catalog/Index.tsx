import { Head, router, usePage } from '@inertiajs/react';
import { Search, X } from 'lucide-react';
import { useFilter } from '@/hooks/use-filter';
import type {
    Category,
    Item,
    PublicAppSettings,
    TaxOrderSettings,
} from '@/types';
import { CartSummary, MobileCartBar } from '../../../Components/CartSummary';
import { CategoryTabs } from '../../../Components/CategoryTabs';
import {
    PublicActiveFilterChips,
    PublicCatalogFilters,
} from '../../../Components/PublicCatalogFilters';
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

    const showMobileCartBar = checkoutAllowed && cart.length > 0;

    return (
        <StorefrontLayout
            subtitle={checkoutAllowed ? 'Menu online' : 'Pratinjau menu'}
            menuUrl={basePath}
            cartCount={cartCount}
            checkoutUrl={showMobileCartBar ? checkoutUrl : undefined}
        >
            <Head title={checkoutAllowed ? 'Menu Toko' : 'Pratinjau Menu'} />
            <main
                className={`mx-auto grid w-full max-w-[1200px] gap-8 px-4 py-8 sm:px-6 lg:grid-cols-12 lg:px-10 lg:py-12 ${
                    showMobileCartBar ? 'pb-28 lg:pb-12' : ''
                }`}
            >
                <section
                    className={`min-w-0 space-y-6 ${
                        checkoutAllowed ? 'lg:col-span-8' : 'lg:col-span-12'
                    }`}
                >
                    <div className="space-y-6 border-b border-[var(--sq-hairline)] pb-6">
                        <div className="max-w-2xl">
                            <p className="sq-eyebrow">
                                {checkoutAllowed
                                    ? 'Menu Toko'
                                    : 'Pratinjau Menu'}
                            </p>
                            <h1 className="mt-3 font-editorial text-[clamp(2.25rem,4.5vw,3.5rem)] leading-[1.06] font-normal tracking-[-0.03em] text-balance text-[var(--sq-ink)]">
                                Pilih yang ingin kamu nikmati.
                            </h1>
                            <p className="mt-3 max-w-xl text-base leading-6 text-[var(--sq-ink-muted)]">
                                {checkoutAllowed
                                    ? 'Telusuri menu yang tersedia, tambahkan ke keranjang, lalu selesaikan pesananmu.'
                                    : 'Lihat daftar menu dan ketersediaan terbaru sebelum memesan di lokasi.'}
                            </p>
                            {appSettings?.store.address && (
                                <p className="mt-2 text-sm text-[var(--sq-ink-medium)]">
                                    {appSettings.store.address}
                                </p>
                            )}
                        </div>

                        <div className="flex flex-wrap items-center gap-2.5">
                            <div className="relative min-w-0 flex-1 sm:max-w-xs">
                                <Search
                                    className="pointer-events-none absolute top-1/2 left-4 size-4 -translate-y-1/2 text-[var(--sq-ink-muted)]"
                                    aria-hidden="true"
                                />
                                <input
                                    type="search"
                                    aria-label="Cari menu"
                                    value={search}
                                    onChange={(event) =>
                                        setSearch(event.target.value)
                                    }
                                    placeholder="Cari menu…"
                                    className="sq-input w-full pr-11 pl-10"
                                />
                                {search && (
                                    <button
                                        type="button"
                                        onClick={() => setSearch('')}
                                        aria-label="Hapus pencarian"
                                        className="absolute top-0 right-0 inline-flex size-11 items-center justify-center rounded-full text-[var(--sq-ink-muted)] hover:text-[var(--sq-ink)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--sq-blue)]"
                                    >
                                        <X
                                            className="size-4"
                                            aria-hidden="true"
                                        />
                                    </button>
                                )}
                            </div>

                            <PublicCatalogFilters
                                filters={filters}
                                onFilter={applyFilters}
                                onReset={handleReset}
                            />
                        </div>
                    </div>

                    {!checkoutAllowed && (
                        <p className="rounded-[20px] bg-[var(--sq-cream)] px-5 py-4 text-sm text-[var(--sq-ink-medium)]">
                            Untuk memesan langsung, pindai QR meja yang tersedia
                            di lokasi toko.
                        </p>
                    )}

                    <PublicActiveFilterChips
                        filters={filters}
                        onFilter={applyFilters}
                        onReset={handleReset}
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
                            aria-label="Navigasi halaman menu"
                            className="flex flex-wrap items-center justify-between gap-3 border-t border-[var(--sq-hairline)] pt-5"
                        >
                            <p className="font-public-mono text-xs text-[var(--sq-ink-muted)] tabular-nums">
                                Halaman {items.meta.current_page} dari{' '}
                                {items.meta.last_page}
                            </p>
                            <div className="flex gap-2">
                                <button
                                    type="button"
                                    className="sq-btn-outline px-4 text-sm"
                                    disabled={items.meta.current_page <= 1}
                                    onClick={() =>
                                        handlePageChange(
                                            items.meta.current_page - 1,
                                        )
                                    }
                                >
                                    Sebelumnya
                                </button>
                                <button
                                    type="button"
                                    className="sq-btn-outline px-4 text-sm"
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
                                    Berikutnya
                                </button>
                            </div>
                        </nav>
                    )}
                </section>

                {checkoutAllowed && (
                    <div className="hidden min-w-0 lg:col-span-4 lg:block">
                        <CartSummary
                            cart={cart}
                            subtotal={subtotal}
                            checkoutUrl={checkoutUrl}
                            onRemove={removeItem}
                        />
                    </div>
                )}
            </main>

            {showMobileCartBar && (
                <MobileCartBar
                    cartCount={cartCount}
                    subtotal={subtotal}
                    checkoutUrl={checkoutUrl}
                />
            )}
        </StorefrontLayout>
    );
}
