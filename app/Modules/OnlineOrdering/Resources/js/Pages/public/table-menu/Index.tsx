import { Head, Link } from '@inertiajs/react';
import { AlertCircle } from 'lucide-react';
import { useState } from 'react';
import type { Category, Item, TaxOrderSettings } from '@/types';
import { CartSummary, MobileCartBar } from '../../../Components/CartSummary';
import { CategoryTabs } from '../../../Components/CategoryTabs';
import { PublicCatalogGrid } from '../../../Components/PublicCatalogGrid';
import { usePublicCart } from '../../../Hooks/use-public-cart';
import StorefrontLayout from '../../../Layouts/StorefrontLayout';

interface TableMenuProps {
    tokenValid: boolean;
    token: string;
    tableNumber: number | null;
    items: { data: Item[] } | Item[];
    categories: { data: Category[] } | Category[];
    taxSettings: TaxOrderSettings;
}

export default function TableMenu({
    tokenValid,
    token,
    tableNumber,
    items,
    categories,
    taxSettings,
}: TableMenuProps) {
    const [selectedCategory, setSelectedCategory] = useState<string>();
    const itemList = Array.isArray(items) ? items : items.data;
    const categoryList = Array.isArray(categories)
        ? categories
        : categories.data;
    const filteredItems = selectedCategory
        ? itemList.filter(
              (item) => String(item.category_id) === selectedCategory,
          )
        : itemList;
    const {
        cart,
        cartCount,
        cartMap,
        checkoutUrl,
        addToCart,
        decrementItem,
        removeItem,
        subtotal,
    } = usePublicCart(taxSettings.tax_rate_decimal, token);

    if (!tokenValid) {
        return (
            <StorefrontLayout>
                <Head title="Tautan Meja Tidak Tersedia" />
                <main className="mx-auto grid w-full max-w-lg flex-1 place-items-center px-4 py-12 sm:px-6">
                    <div className="sq-card-feature w-full space-y-5 p-8 text-center sm:p-10">
                        <AlertCircle
                            className="mx-auto size-9 text-[var(--sq-critical)]"
                            aria-hidden="true"
                        />
                        <div className="space-y-2">
                            <h1 className="font-editorial text-3xl font-normal tracking-[-0.025em] text-[var(--sq-ink)]">
                                Tautan meja tidak tersedia
                            </h1>
                            <p className="text-sm leading-6 text-[var(--sq-ink-muted)]">
                                Minta QR meja terbaru kepada staf atau pesan
                                langsung di kasir.
                            </p>
                        </div>
                        <Link href="/menu" className="sq-btn-primary">
                            Lihat Menu Toko
                        </Link>
                    </div>
                </main>
            </StorefrontLayout>
        );
    }

    const showMobileCartBar = cart.length > 0;

    return (
        <StorefrontLayout
            subtitle={`Meja ${tableNumber}`}
            menuUrl={`/order/${encodeURIComponent(token)}`}
            cartCount={cartCount}
            checkoutUrl={showMobileCartBar ? checkoutUrl : undefined}
        >
            <Head title={`Menu Meja ${tableNumber}`} />
            <main
                className={`mx-auto grid w-full max-w-[1200px] gap-8 px-4 py-8 sm:px-6 lg:grid-cols-12 lg:px-10 lg:py-12 ${
                    showMobileCartBar ? 'pb-28 lg:pb-12' : ''
                }`}
            >
                <section className="min-w-0 space-y-6 lg:col-span-8">
                    <div className="border-b border-[var(--sq-hairline)] pb-6">
                        <p className="sq-eyebrow">Pesan di Tempat</p>
                        <h1 className="mt-3 font-editorial text-[clamp(2.25rem,4.5vw,3.5rem)] leading-[1.06] font-normal tracking-[-0.03em] text-[var(--sq-ink)]">
                            Menu untuk Meja {tableNumber}
                        </h1>
                        <p className="mt-3 text-base text-[var(--sq-ink-muted)]">
                            Pilih menu, lalu lanjutkan pesanan dari keranjang.
                        </p>
                    </div>
                    <CategoryTabs
                        categories={categoryList}
                        selected={selectedCategory}
                        onSelect={setSelectedCategory}
                    />
                    <PublicCatalogGrid
                        items={filteredItems}
                        cartMap={cartMap}
                        onAdd={addToCart}
                        onDecrement={decrementItem}
                        onResetFilters={() => setSelectedCategory(undefined)}
                    />
                </section>

                <div className="hidden min-w-0 lg:col-span-4 lg:block">
                    <CartSummary
                        cart={cart}
                        subtotal={subtotal}
                        checkoutUrl={checkoutUrl}
                        onRemove={removeItem}
                    />
                </div>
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
