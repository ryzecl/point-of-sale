import { Minus, PackageOpen, Plus } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { formatCurrency } from '@/lib/format-utils';
import { getStockBadgeClass } from '@/lib/status-styles';
import type { Item } from '@/types';
import { MAX_PUBLIC_ITEM_QUANTITY } from '../Hooks/use-public-cart';

interface PublicCatalogGridProps {
    items: Item[];
    cartMap: Map<number, number>;
    onAdd: (item: Item) => void;
    onDecrement: (itemId: number) => void;
    onResetFilters?: () => void;
    readOnly?: boolean;
}

export function PublicCatalogGrid({
    items,
    cartMap,
    onAdd,
    onDecrement,
    onResetFilters,
    readOnly = false,
}: PublicCatalogGridProps) {
    if (items.length === 0) {
        return (
            <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-border bg-card p-10 text-center">
                <PackageOpen
                    className="mb-3 size-8 text-muted-foreground"
                    aria-hidden="true"
                />
                <p className="text-sm font-semibold text-foreground">
                    No matching menu items
                </p>
                <p className="mt-1 text-xs text-muted-foreground">
                    Try another keyword, category, or clear active filters.
                </p>
                {onResetFilters && (
                    <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        className="mt-4 min-h-10"
                        onClick={onResetFilters}
                    >
                        Reset Filters
                    </Button>
                )}
            </div>
        );
    }

    return (
        <div className="grid gap-3 sm:grid-cols-2">
            {items.map((item) => {
                const inCart = cartMap.get(item.id) ?? 0;
                const outOfStock = item.stock <= 0;

                return (
                    <article
                        key={item.id}
                        className="flex flex-col justify-between gap-3 overflow-hidden rounded-xl border border-border bg-card"
                    >
                        {item.img && (
                            <div className="aspect-4/3 w-full overflow-hidden border-b border-border bg-muted">
                                <img
                                    src={
                                        item.img.startsWith('http') ||
                                        item.img.startsWith('/')
                                            ? item.img
                                            : `/storage/${item.img}`
                                    }
                                    alt={item.name}
                                    className="h-full w-full object-cover"
                                    loading="lazy"
                                />
                            </div>
                        )}

                        <div className="flex flex-1 flex-col justify-between gap-3 p-4">
                            <div className="space-y-1.5">
                                <div className="flex items-start justify-between gap-2">
                                    <h2 className="font-heading text-sm font-semibold text-foreground capitalize">
                                        {item.name}
                                    </h2>
                                    <Badge
                                        className={`shrink-0 font-mono text-[10px] ${getStockBadgeClass(item.stock, item.min_stock)}`}
                                    >
                                        {outOfStock
                                            ? 'Sold out'
                                            : `${item.stock} left`}
                                    </Badge>
                                </div>
                                {item.category?.cat_name && (
                                    <p className="text-xs font-medium text-muted-foreground capitalize">
                                        {item.category.cat_name}
                                    </p>
                                )}
                                {item.description && (
                                    <p className="line-clamp-2 text-xs text-muted-foreground">
                                        {item.description}
                                    </p>
                                )}
                                <p className="font-mono text-sm font-bold text-foreground tabular-nums">
                                    {formatCurrency(Number(item.price))}
                                </p>
                            </div>

                            {!readOnly &&
                                (inCart > 0 ? (
                                    <div className="flex items-center justify-between gap-2">
                                        <Button
                                            type="button"
                                            variant="outline"
                                            size="icon"
                                            className="h-11 w-11"
                                            onClick={() => onDecrement(item.id)}
                                            aria-label={`Remove one ${item.name}`}
                                        >
                                            <Minus
                                                className="size-4"
                                                aria-hidden="true"
                                            />
                                        </Button>
                                        <span className="font-mono text-sm font-bold tabular-nums">
                                            {inCart}
                                        </span>
                                        <Button
                                            type="button"
                                            variant="outline"
                                            size="icon"
                                            className="h-11 w-11"
                                            disabled={
                                                inCart >=
                                                Math.min(
                                                    item.stock,
                                                    MAX_PUBLIC_ITEM_QUANTITY,
                                                )
                                            }
                                            onClick={() => onAdd(item)}
                                            aria-label={`Add one ${item.name}`}
                                        >
                                            <Plus
                                                className="size-4"
                                                aria-hidden="true"
                                            />
                                        </Button>
                                    </div>
                                ) : !outOfStock ? (
                                    <Button
                                        type="button"
                                        variant="outline"
                                        className="min-h-11 w-full gap-1.5"
                                        onClick={() => onAdd(item)}
                                        aria-label={`Add ${item.name}`}
                                    >
                                        <Plus
                                            className="size-4"
                                            aria-hidden="true"
                                        />
                                        Add
                                    </Button>
                                ) : null)}
                        </div>
                    </article>
                );
            })}
        </div>
    );
}
