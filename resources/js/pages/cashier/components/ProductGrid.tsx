import { ShoppingCart } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { formatCurrency } from '@/lib/format-utils';
import { getStockBadgeClass } from '@/lib/status-styles';
import { cn } from '@/lib/utils';
import type { Item } from '@/types';

interface ProductGridProps {
    products: Item[];
    meta?: {
        current_page: number;
        last_page: number;
    };
    onAddToCart: (item: Item) => void;
    onPageChange: (page: number) => void;
}

export default function ProductGrid({
    products,
    meta,
    onAddToCart,
    onPageChange,
}: ProductGridProps) {
    return (
        <div className="no-scrollbar flex-1 pr-1 pb-4 lg:overflow-y-auto">
            <div className="grid grid-cols-2 content-start gap-3 sm:grid-cols-3 md:grid-cols-4 lg:gap-4 xl:grid-cols-6 2xl:grid-cols-8">
                {products.length > 0 ? (
                    products.map((item) => {
                        const stock = item.stock ?? 0;
                        const minStock = item.min_stock ?? 0;
                        const isOutOfStock = stock <= 0;

                        return (
                            <button
                                key={item.id}
                                type="button"
                                disabled={isOutOfStock}
                                onClick={() => onAddToCart(item)}
                                aria-label={
                                    isOutOfStock
                                        ? `${item.name}, out of stock`
                                        : `Add ${item.name} to order, ${formatCurrency(Number(item.price))}`
                                }
                                className={cn(
                                    'surface-ring group relative flex flex-col overflow-hidden rounded-xl border border-border bg-card text-left transition-colors transition-shadow focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none',
                                    isOutOfStock
                                        ? 'cursor-not-allowed opacity-60'
                                        : 'cursor-pointer hover:border-primary/60 hover:bg-muted/30 active:bg-muted/50',
                                )}
                            >
                                <div className="absolute top-1.5 right-1.5 z-10">
                                    <Badge
                                        variant="secondary"
                                        className="border border-border/80 bg-secondary/95 px-1.5 py-0 text-[10px] font-medium text-secondary-foreground"
                                    >
                                        {item.category?.cat_name ||
                                            'Uncategorized'}
                                    </Badge>
                                </div>

                                <div className="relative aspect-4/3 w-full overflow-hidden bg-muted/40">
                                    {item.img ? (
                                        <img
                                            src={item.img}
                                            alt={item.name}
                                            className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                                        />
                                    ) : (
                                        <div className="flex h-full items-center justify-center text-muted-foreground">
                                            <ShoppingCart
                                                className="h-8 w-8 opacity-40"
                                                aria-hidden="true"
                                            />
                                        </div>
                                    )}
                                </div>

                                <div className="flex flex-1 flex-col gap-1.5 p-2.5">
                                    <span className="line-clamp-1 text-sm leading-tight font-semibold text-foreground capitalize">
                                        {item.name}
                                    </span>
                                    <div className="flex items-center gap-1 text-[10px] text-muted-foreground">
                                        <span>Stock:</span>
                                        <Badge
                                            className={`h-4 px-1.5 text-[9px] tabular-nums ${getStockBadgeClass(stock, minStock)}`}
                                        >
                                            {stock}
                                        </Badge>
                                    </div>
                                    <span className="mt-auto text-sm font-bold tracking-tight text-primary tabular-nums">
                                        {formatCurrency(Number(item.price))}
                                    </span>
                                </div>
                            </button>
                        );
                    })
                ) : (
                    <div className="col-span-full rounded-xl border border-dashed border-border py-12 text-center">
                        <p className="text-sm font-medium text-foreground">
                            No matching products found
                        </p>
                        <p className="mt-1 text-xs text-muted-foreground">
                            Try clearing your search term or switching category
                            filters.
                        </p>
                    </div>
                )}
            </div>

            {meta && meta.last_page > 1 && (
                <div className="mt-6 mb-4 flex items-center justify-between border-t border-border pt-4 lg:justify-center lg:gap-8">
                    <Button
                        variant="outline"
                        className="min-h-10 rounded-md px-4 sm:min-h-9"
                        onClick={() => onPageChange(meta.current_page - 1)}
                        disabled={meta.current_page === 1}
                    >
                        Previous
                    </Button>

                    <span className="text-sm font-medium text-muted-foreground tabular-nums">
                        Page {meta.current_page} of {meta.last_page}
                    </span>

                    <Button
                        variant="outline"
                        className="min-h-10 rounded-md px-4 sm:min-h-9"
                        onClick={() => onPageChange(meta.current_page + 1)}
                        disabled={meta.current_page === meta.last_page}
                    >
                        Next
                    </Button>
                </div>
            )}
        </div>
    );
}
