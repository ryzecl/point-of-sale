import { Minus, PackageOpen, Plus, UtensilsCrossed } from 'lucide-react';
import { formatCurrency } from '@/lib/format-utils';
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
            <div className="sq-card-feature flex flex-col items-center justify-center border border-dashed border-[var(--sq-control-border)] p-10 text-center">
                <PackageOpen
                    className="mb-3 size-8 text-[var(--sq-ink-muted)]"
                    aria-hidden="true"
                />
                <p className="text-base font-medium text-[var(--sq-ink)]">
                    Tidak ada menu yang cocok
                </p>
                <p className="mt-1.5 max-w-sm text-sm leading-6 text-[var(--sq-ink-muted)]">
                    Coba kata kunci lain atau atur ulang filter untuk melihat
                    pilihan yang tersedia.
                </p>
                {onResetFilters && (
                    <button
                        type="button"
                        onClick={onResetFilters}
                        className="sq-btn-secondary mt-5 text-sm"
                    >
                        Atur Ulang Filter
                    </button>
                )}
            </div>
        );
    }

    return (
        <div className="grid gap-6 sm:grid-cols-2 xl:grid-cols-3">
            {items.map((item) => {
                const inCart = cartMap.get(item.id) ?? 0;
                const outOfStock = item.stock <= 0;

                return (
                    <article
                        key={item.id}
                        className="group flex flex-col justify-between overflow-hidden rounded-[24px] border border-transparent bg-[var(--sq-cream)] transition-colors hover:border-[var(--sq-hairline)] motion-reduce:transition-none lg:rounded-[32px]"
                    >
                        <div className="relative aspect-[4/3] w-full overflow-hidden bg-[var(--sq-surface-subtle)]">
                            {item.img ? (
                                <img
                                    src={
                                        item.img.startsWith('http') ||
                                        item.img.startsWith('/')
                                            ? item.img
                                            : `/storage/${item.img}`
                                    }
                                    alt={item.name}
                                    className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03] motion-reduce:transition-none"
                                    loading="lazy"
                                    width="640"
                                    height="480"
                                />
                            ) : (
                                <div className="flex h-full items-center justify-center text-[var(--sq-ink-muted)]">
                                    <UtensilsCrossed
                                        className="size-8"
                                        aria-hidden="true"
                                    />
                                </div>
                            )}
                            <span className="absolute top-3 left-3 rounded-full bg-[var(--sq-canvas)] px-3 py-1 text-xs font-medium text-[var(--sq-ink)] capitalize">
                                {item.category?.cat_name ?? 'Menu'}
                            </span>
                            {outOfStock && (
                                <span className="absolute top-3 right-3 rounded-full border border-[var(--sq-critical)] bg-[var(--sq-canvas)] px-3 py-1 text-xs font-medium text-[var(--sq-critical)]">
                                    Habis
                                </span>
                            )}
                        </div>

                        <div className="flex flex-1 flex-col justify-between gap-4 p-5 sm:p-6">
                            <div className="space-y-1.5">
                                <h2 className="text-lg font-medium tracking-[-0.015em] text-[var(--sq-ink)] capitalize">
                                    {item.name}
                                </h2>
                                {item.description && (
                                    <p className="line-clamp-2 text-sm leading-6 text-[var(--sq-ink-muted)]">
                                        {item.description}
                                    </p>
                                )}
                            </div>

                            <div className="flex items-center justify-between gap-3 border-t border-[var(--sq-hairline)] pt-4">
                                <p className="font-public-mono text-base font-medium text-[var(--sq-ink)] tabular-nums">
                                    {formatCurrency(Number(item.price))}
                                </p>
                                {!readOnly &&
                                    (inCart > 0 ? (
                                        <div className="flex items-center gap-2">
                                            <button
                                                type="button"
                                                onClick={() =>
                                                    onDecrement(item.id)
                                                }
                                                aria-label={`Kurangi satu ${item.name}`}
                                                className="inline-flex size-11 items-center justify-center rounded-full border border-[var(--sq-control-border)] bg-[var(--sq-canvas)] text-[var(--sq-ink)] transition-colors hover:border-[var(--sq-ink)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--sq-blue)] motion-reduce:transition-none"
                                            >
                                                <Minus
                                                    className="size-4"
                                                    aria-hidden="true"
                                                />
                                            </button>
                                            <span className="min-w-5 text-center font-public-mono text-sm font-medium tabular-nums">
                                                {inCart}
                                            </span>
                                            <button
                                                type="button"
                                                disabled={
                                                    inCart >=
                                                    Math.min(
                                                        item.stock,
                                                        MAX_PUBLIC_ITEM_QUANTITY,
                                                    )
                                                }
                                                onClick={() => onAdd(item)}
                                                aria-label={`Tambah satu ${item.name}`}
                                                className="inline-flex size-11 items-center justify-center rounded-full border border-[var(--sq-control-border)] bg-[var(--sq-canvas)] text-[var(--sq-ink)] transition-colors hover:border-[var(--sq-ink)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--sq-blue)] disabled:pointer-events-none disabled:opacity-45 motion-reduce:transition-none"
                                            >
                                                <Plus
                                                    className="size-4"
                                                    aria-hidden="true"
                                                />
                                            </button>
                                        </div>
                                    ) : !outOfStock ? (
                                        <button
                                            type="button"
                                            onClick={() => onAdd(item)}
                                            aria-label={`Tambah ${item.name}`}
                                            className="sq-btn-secondary px-4 text-sm"
                                        >
                                            <Plus
                                                className="size-4"
                                                aria-hidden="true"
                                            />
                                            <span>Tambah</span>
                                        </button>
                                    ) : (
                                        <span className="text-sm font-medium text-[var(--sq-ink-muted)]">
                                            Tidak tersedia
                                        </span>
                                    ))}
                            </div>
                        </div>
                    </article>
                );
            })}
        </div>
    );
}
