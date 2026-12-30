import { Head, Link } from '@inertiajs/react';
import { AlertCircle } from 'lucide-react';
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import type { Category, Item, TaxOrderSettings } from '@/types';
import { CartSummary } from '../../../Components/CartSummary';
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
                <Head title="Table Link Unavailable" />
                <main className="mx-auto grid w-full max-w-lg flex-1 place-items-center px-4 py-10 sm:px-6">
                    <div className="space-y-4 rounded-xl border border-border bg-card p-6 text-center">
                        <AlertCircle
                            className="mx-auto size-8 text-destructive"
                            aria-hidden="true"
                        />
                        <h1 className="font-heading text-xl font-bold">
                            Table link unavailable
                        </h1>
                        <p className="text-sm leading-6 text-muted-foreground">
                            Ask our staff for a fresh QR code or order at the
                            counter.
                        </p>
                        <Button asChild variant="outline" className="min-h-11">
                            <Link href="/menu">Browse Menu</Link>
                        </Button>
                    </div>
                </main>
            </StorefrontLayout>
        );
    }

    return (
        <StorefrontLayout
            subtitle={`Table ${tableNumber}`}
            menuUrl={`/order/${encodeURIComponent(token)}`}
            cartCount={cartCount}
            checkoutUrl={cart.length > 0 ? checkoutUrl : undefined}
        >
            <Head title={`Menu for Table ${tableNumber}`} />
            <main className="mx-auto grid w-full max-w-6xl gap-6 px-4 py-6 sm:px-6 lg:grid-cols-12">
                <section className="min-w-0 space-y-4 lg:col-span-8">
                    <h1 className="font-heading text-2xl font-bold tracking-tight">
                        Menu for Table {tableNumber}
                    </h1>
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

                <div className="min-w-0 lg:col-span-4">
                    <CartSummary
                        cart={cart}
                        subtotal={subtotal}
                        checkoutUrl={checkoutUrl}
                        onRemove={removeItem}
                    />
                </div>
            </main>
        </StorefrontLayout>
    );
}
