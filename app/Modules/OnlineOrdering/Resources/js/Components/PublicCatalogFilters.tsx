import { Check, ChevronDown, SlidersHorizontal, X } from 'lucide-react';
import { useState } from 'react';
import {
    Popover,
    PopoverContent,
    PopoverTrigger,
} from '@/components/ui/popover';
import {
    Sheet,
    SheetContent,
    SheetDescription,
    SheetHeader,
    SheetTitle,
    SheetTrigger,
} from '@/components/ui/sheet';
import { formatCurrency } from '@/lib/format-utils';

export interface PublicCatalogFilterValues {
    search?: string;
    category_id?: string;
    min_price?: string;
    max_price?: string;
    stock_status?: string;
    perPage?: string;
}

interface PublicCatalogFiltersProps {
    filters: PublicCatalogFilterValues;
    onFilter: (next: Record<string, string | undefined>) => void;
    onReset: () => void;
}

const stockOptions = [
    { value: 'available', label: 'Tersedia' },
    { value: 'low_stock', label: 'Stok menipis' },
    { value: 'out_of_stock', label: 'Habis' },
];

const stockLabels: Record<string, string> = {
    available: 'Tersedia',
    low_stock: 'Stok menipis',
    out_of_stock: 'Habis',
};

export function PublicCatalogFilters({
    filters,
    onFilter,
    onReset,
}: PublicCatalogFiltersProps) {
    const [stockOpen, setStockOpen] = useState(false);
    const [priceOpen, setPriceOpen] = useState(false);
    const [sheetOpen, setSheetOpen] = useState(false);
    const [draftMin, setDraftMin] = useState(filters.min_price ?? '');
    const [draftMax, setDraftMax] = useState(filters.max_price ?? '');
    const [draftStock, setDraftStock] = useState(filters.stock_status ?? '');

    const hasPriceFilter = Boolean(filters.min_price || filters.max_price);
    const activeCount = [
        filters.stock_status,
        hasPriceFilter ? '1' : '',
    ].filter(Boolean).length;

    const handlePriceOpen = (next: boolean) => {
        if (next) {
            setDraftMin(filters.min_price ?? '');
            setDraftMax(filters.max_price ?? '');
        }

        setPriceOpen(next);
    };

    const handleSheetOpen = (next: boolean) => {
        if (next) {
            setDraftMin(filters.min_price ?? '');
            setDraftMax(filters.max_price ?? '');
            setDraftStock(filters.stock_status ?? '');
        }

        setSheetOpen(next);
    };

    const applyPrice = () => {
        onFilter({
            min_price: draftMin.trim() || undefined,
            max_price: draftMax.trim() || undefined,
        });
        setPriceOpen(false);
    };

    const clearPrice = () => {
        setDraftMin('');
        setDraftMax('');
        onFilter({ min_price: undefined, max_price: undefined });
        setPriceOpen(false);
    };

    const applySheet = () => {
        onFilter({
            stock_status: draftStock || undefined,
            min_price: draftMin.trim() || undefined,
            max_price: draftMax.trim() || undefined,
        });
        setSheetOpen(false);
    };

    return (
        <>
            <div className="hidden items-center gap-2 md:flex">
                <Popover open={stockOpen} onOpenChange={setStockOpen}>
                    <PopoverTrigger asChild>
                        <button
                            type="button"
                            className={`inline-flex min-h-11 items-center gap-2 rounded-full border px-4 text-sm font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--sq-blue)] motion-reduce:transition-none ${
                                filters.stock_status
                                    ? 'border-[var(--sq-blue)] bg-[var(--sq-canvas)] text-[var(--sq-blue)]'
                                    : 'border-[var(--sq-control-border)] bg-[var(--sq-canvas)] text-[var(--sq-ink)] hover:border-[var(--sq-ink)]'
                            }`}
                        >
                            <span>
                                {filters.stock_status
                                    ? (stockLabels[filters.stock_status] ??
                                      'Stok')
                                    : 'Stok'}
                            </span>
                            <ChevronDown
                                className="size-4"
                                aria-hidden="true"
                            />
                        </button>
                    </PopoverTrigger>
                    <PopoverContent
                        align="end"
                        className="public-square w-52 rounded-[20px] border border-[var(--sq-hairline)] bg-[var(--sq-canvas)] p-2 font-public-sans text-[var(--sq-ink)] shadow-sm"
                    >
                        <button
                            type="button"
                            onClick={() => {
                                onFilter({ stock_status: undefined });
                                setStockOpen(false);
                            }}
                            className="flex min-h-11 w-full items-center justify-between rounded-full px-3.5 text-sm font-medium text-[var(--sq-ink)] transition-colors hover:bg-[var(--sq-cream)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--sq-blue)]"
                        >
                            <span>Semua stok</span>
                            {!filters.stock_status && (
                                <Check className="size-4" aria-hidden="true" />
                            )}
                        </button>
                        {stockOptions.map((option) => {
                            const selected =
                                filters.stock_status === option.value;

                            return (
                                <button
                                    key={option.value}
                                    type="button"
                                    onClick={() => {
                                        onFilter({
                                            stock_status: selected
                                                ? undefined
                                                : option.value,
                                        });
                                        setStockOpen(false);
                                    }}
                                    className="flex min-h-11 w-full items-center justify-between rounded-full px-3.5 text-sm font-medium text-[var(--sq-ink)] transition-colors hover:bg-[var(--sq-cream)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--sq-blue)]"
                                >
                                    <span>{option.label}</span>
                                    {selected && (
                                        <Check
                                            className="size-4"
                                            aria-hidden="true"
                                        />
                                    )}
                                </button>
                            );
                        })}
                    </PopoverContent>
                </Popover>

                <Popover open={priceOpen} onOpenChange={handlePriceOpen}>
                    <PopoverTrigger asChild>
                        <button
                            type="button"
                            className={`inline-flex min-h-11 items-center gap-2 rounded-full border px-4 text-sm font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--sq-blue)] motion-reduce:transition-none ${
                                hasPriceFilter
                                    ? 'border-[var(--sq-blue)] bg-[var(--sq-canvas)] text-[var(--sq-blue)]'
                                    : 'border-[var(--sq-control-border)] bg-[var(--sq-canvas)] text-[var(--sq-ink)] hover:border-[var(--sq-ink)]'
                            }`}
                        >
                            <span>Harga</span>
                            <ChevronDown
                                className="size-4"
                                aria-hidden="true"
                            />
                        </button>
                    </PopoverTrigger>
                    <PopoverContent
                        align="end"
                        className="public-square w-72 space-y-4 rounded-[24px] border border-[var(--sq-hairline)] bg-[var(--sq-canvas)] p-4 font-public-sans text-[var(--sq-ink)] shadow-sm"
                    >
                        <div className="grid grid-cols-2 gap-3">
                            <div className="space-y-1.5">
                                <label
                                    htmlFor="public-min-price"
                                    className="block text-xs font-medium text-[var(--sq-ink-muted)]"
                                >
                                    Minimum
                                </label>
                                <input
                                    id="public-min-price"
                                    type="number"
                                    min={0}
                                    inputMode="numeric"
                                    placeholder="0"
                                    value={draftMin}
                                    onChange={(e) =>
                                        setDraftMin(e.target.value)
                                    }
                                    className="sq-input w-full font-public-mono tabular-nums"
                                />
                            </div>
                            <div className="space-y-1.5">
                                <label
                                    htmlFor="public-max-price"
                                    className="block text-xs font-medium text-[var(--sq-ink-muted)]"
                                >
                                    Maksimum
                                </label>
                                <input
                                    id="public-max-price"
                                    type="number"
                                    min={0}
                                    inputMode="numeric"
                                    placeholder="Tanpa batas"
                                    value={draftMax}
                                    onChange={(e) =>
                                        setDraftMax(e.target.value)
                                    }
                                    className="sq-input w-full font-public-mono tabular-nums"
                                />
                            </div>
                        </div>
                        <div className="flex items-center justify-between gap-2">
                            <button
                                type="button"
                                onClick={clearPrice}
                                className="sq-btn-outline px-4 text-sm"
                            >
                                Hapus
                            </button>
                            <button
                                type="button"
                                onClick={applyPrice}
                                className="sq-btn-primary px-5 text-sm"
                            >
                                Terapkan
                            </button>
                        </div>
                    </PopoverContent>
                </Popover>
            </div>

            <div className="md:hidden">
                <Sheet open={sheetOpen} onOpenChange={handleSheetOpen}>
                    <SheetTrigger asChild>
                        <button
                            type="button"
                            className={`inline-flex min-h-11 items-center gap-2 rounded-full border px-4 text-sm font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--sq-blue)] motion-reduce:transition-none ${
                                activeCount > 0
                                    ? 'border-[var(--sq-blue)] bg-[var(--sq-canvas)] text-[var(--sq-blue)]'
                                    : 'border-[var(--sq-control-border)] bg-[var(--sq-canvas)] text-[var(--sq-ink)]'
                            }`}
                        >
                            <SlidersHorizontal
                                className="size-4"
                                aria-hidden="true"
                            />
                            <span>Filter</span>
                            {activeCount > 0 && (
                                <span className="inline-flex min-w-5 items-center justify-center rounded-full bg-[var(--sq-ink)] px-1.5 py-0.5 font-public-mono text-xs leading-none text-[var(--sq-canvas)] tabular-nums">
                                    {activeCount}
                                </span>
                            )}
                        </button>
                    </SheetTrigger>
                    <SheetContent
                        side="bottom"
                        className="public-square rounded-t-[28px] border-t border-[var(--sq-hairline)] bg-[var(--sq-canvas)] p-6 font-public-sans text-[var(--sq-ink)]"
                    >
                        <SheetHeader className="text-left">
                            <SheetTitle className="font-editorial text-2xl font-normal tracking-[-0.02em] text-[var(--sq-ink)]">
                                Filter Menu
                            </SheetTitle>
                            <SheetDescription className="text-sm text-[var(--sq-ink-muted)]">
                                Saring menu berdasarkan ketersediaan stok atau
                                rentang harga.
                            </SheetDescription>
                        </SheetHeader>

                        <div className="mt-6 space-y-6">
                            <div className="space-y-2.5">
                                <p className="text-sm font-medium text-[var(--sq-ink)]">
                                    Status Stok
                                </p>
                                <div className="flex flex-wrap gap-2">
                                    <button
                                        type="button"
                                        aria-pressed={!draftStock}
                                        onClick={() => setDraftStock('')}
                                        className={`min-h-11 rounded-full px-4 text-sm font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--sq-blue)] ${
                                            !draftStock
                                                ? 'bg-[var(--sq-ink)] text-[var(--sq-canvas)]'
                                                : 'border border-[var(--sq-control-border)] bg-[var(--sq-canvas)] text-[var(--sq-ink)]'
                                        }`}
                                    >
                                        Semua
                                    </button>
                                    {stockOptions.map((option) => {
                                        const selected =
                                            draftStock === option.value;

                                        return (
                                            <button
                                                key={option.value}
                                                type="button"
                                                aria-pressed={selected}
                                                onClick={() =>
                                                    setDraftStock(
                                                        selected
                                                            ? ''
                                                            : option.value,
                                                    )
                                                }
                                                className={`min-h-11 rounded-full px-4 text-sm font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--sq-blue)] ${
                                                    selected
                                                        ? 'bg-[var(--sq-ink)] text-[var(--sq-canvas)]'
                                                        : 'border border-[var(--sq-control-border)] bg-[var(--sq-canvas)] text-[var(--sq-ink)]'
                                                }`}
                                            >
                                                {option.label}
                                            </button>
                                        );
                                    })}
                                </div>
                            </div>

                            <div className="grid grid-cols-2 gap-3">
                                <div className="space-y-1.5">
                                    <label
                                        htmlFor="mobile-min-price"
                                        className="block text-sm font-medium text-[var(--sq-ink)]"
                                    >
                                        Harga Min
                                    </label>
                                    <input
                                        id="mobile-min-price"
                                        type="number"
                                        min={0}
                                        inputMode="numeric"
                                        placeholder="0"
                                        value={draftMin}
                                        onChange={(e) =>
                                            setDraftMin(e.target.value)
                                        }
                                        className="sq-input w-full font-public-mono tabular-nums"
                                    />
                                </div>
                                <div className="space-y-1.5">
                                    <label
                                        htmlFor="mobile-max-price"
                                        className="block text-sm font-medium text-[var(--sq-ink)]"
                                    >
                                        Harga Maks
                                    </label>
                                    <input
                                        id="mobile-max-price"
                                        type="number"
                                        min={0}
                                        inputMode="numeric"
                                        placeholder="Tanpa batas"
                                        value={draftMax}
                                        onChange={(e) =>
                                            setDraftMax(e.target.value)
                                        }
                                        className="sq-input w-full font-public-mono tabular-nums"
                                    />
                                </div>
                            </div>

                            <div className="grid grid-cols-2 gap-3 pt-2">
                                <button
                                    type="button"
                                    onClick={() => {
                                        onReset();
                                        setSheetOpen(false);
                                    }}
                                    className="sq-btn-outline w-full"
                                >
                                    Atur Ulang
                                </button>
                                <button
                                    type="button"
                                    onClick={applySheet}
                                    className="sq-btn-primary w-full"
                                >
                                    Terapkan
                                </button>
                            </div>
                        </div>
                    </SheetContent>
                </Sheet>
            </div>
        </>
    );
}

export function PublicActiveFilterChips({
    filters,
    onFilter,
    onReset,
}: PublicCatalogFiltersProps) {
    const chips: Array<{
        key: string;
        label: string;
        value: string;
        onRemove: () => void;
    }> = [];

    if (filters.stock_status) {
        chips.push({
            key: 'stock_status',
            label: 'Stok',
            value: stockLabels[filters.stock_status] ?? filters.stock_status,
            onRemove: () => onFilter({ stock_status: undefined }),
        });
    }

    if (filters.min_price || filters.max_price) {
        const minLabel = filters.min_price
            ? formatCurrency(Number(filters.min_price))
            : 'Rp 0';
        const maxLabel = filters.max_price
            ? formatCurrency(Number(filters.max_price))
            : 'Tanpa batas';

        chips.push({
            key: 'price_range',
            label: 'Harga',
            value: `${minLabel} - ${maxLabel}`,
            onRemove: () =>
                onFilter({ min_price: undefined, max_price: undefined }),
        });
    }

    if (chips.length === 0) {
        return null;
    }

    return (
        <div className="flex flex-wrap items-center gap-2">
            {chips.map((chip) => (
                <span
                    key={chip.key}
                    className="inline-flex min-h-11 items-center gap-1.5 rounded-full border border-[var(--sq-hairline)] bg-[var(--sq-cream)] pr-1.5 pl-4 text-xs text-[var(--sq-ink)]"
                >
                    <span className="text-[var(--sq-ink-muted)]">
                        {chip.label}:
                    </span>
                    <span className="font-medium">{chip.value}</span>
                    <button
                        type="button"
                        onClick={chip.onRemove}
                        aria-label={`Hapus filter ${chip.label}`}
                        className="inline-flex size-9 items-center justify-center rounded-full text-[var(--sq-ink-muted)] transition-colors hover:bg-[var(--sq-canvas)] hover:text-[var(--sq-ink)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--sq-blue)]"
                    >
                        <X className="size-3.5" aria-hidden="true" />
                    </button>
                </span>
            ))}
            <button
                type="button"
                onClick={onReset}
                className="inline-flex min-h-11 items-center rounded-full px-3 text-xs font-medium text-[var(--sq-blue)] transition-colors hover:bg-[var(--sq-cream)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--sq-blue)]"
            >
                Atur ulang semua
            </button>
        </div>
    );
}
