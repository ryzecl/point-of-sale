import { Check, ChevronDown, DollarSign, Layers, Package } from 'lucide-react';
import { useState } from 'react';
import type { ActiveFilterChip } from '@/components/active-filter-chips';
import { ItemFilterSheet } from '@/components/item-filter-sheet';
import type { ItemFilterValues } from '@/components/item-filter-sheet';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
    Popover,
    PopoverContent,
    PopoverTrigger,
} from '@/components/ui/popover';
import { formatCurrency } from '@/lib/format-utils';
import { cn } from '@/lib/utils';
import type { Category } from '@/types';

interface ItemFiltersBarProps {
    categories: Category[];
    filters: ItemFilterValues & {
        is_active?: string;
        is_low_stock?: string;
    };
    onFilter: (filters: Record<string, any>) => void;
    onReset: () => void;
    hideCategory?: boolean;
}

const stockOptions = [
    { value: 'available', label: 'Available (Stock > 0)' },
    { value: 'low_stock', label: 'Low Stock' },
    { value: 'out_of_stock', label: 'Out of Stock' },
];

const stockBadgeLabels: Record<string, string> = {
    available: 'Available',
    low_stock: 'Low Stock',
    out_of_stock: 'Out of Stock',
};

export function ItemFiltersBar({
    categories,
    filters,
    onFilter,
    onReset,
    hideCategory = false,
}: ItemFiltersBarProps) {
    const [categoryOpen, setCategoryOpen] = useState(false);
    const [stockOpen, setStockOpen] = useState(false);
    const [priceOpen, setPriceOpen] = useState(false);
    const [draftMin, setDraftMin] = useState(filters.min_price || '');
    const [draftMax, setDraftMax] = useState(filters.max_price || '');

    const selectedCategory = categories.find(
        (c) => String(c.id) === String(filters.category_id),
    );
    const selectedStock = stockOptions.find(
        (o) => o.value === filters.stock_status,
    );
    const hasPriceFilter = Boolean(filters.min_price || filters.max_price);

    const handlePriceOpenChange = (nextOpen: boolean) => {
        if (nextOpen) {
            setDraftMin(filters.min_price || '');
            setDraftMax(filters.max_price || '');
        }

        setPriceOpen(nextOpen);
    };

    const handleApplyPrice = () => {
        onFilter({
            min_price: draftMin || undefined,
            max_price: draftMax || undefined,
        });
        setPriceOpen(false);
    };

    const handleClearPrice = () => {
        setDraftMin('');
        setDraftMax('');
        onFilter({ min_price: undefined, max_price: undefined });
        setPriceOpen(false);
    };

    return (
        <>
            <div className="hidden items-center gap-2 md:flex">
                {!hideCategory && (
                    <Popover open={categoryOpen} onOpenChange={setCategoryOpen}>
                        <PopoverTrigger asChild>
                            <Button
                                type="button"
                                variant="outline"
                                size="sm"
                                className={cn(
                                    'h-9 border-dashed px-3',
                                    selectedCategory && 'border-primary/60',
                                )}
                            >
                                <Layers
                                    className="mr-1.5 h-3.5 w-3.5 text-muted-foreground"
                                    aria-hidden="true"
                                />
                                <span>Category</span>
                                {selectedCategory && (
                                    <span className="ml-1.5 rounded bg-muted px-1.5 py-0.5 text-[11px] font-medium capitalize">
                                        {selectedCategory.cat_name}
                                    </span>
                                )}
                                <ChevronDown
                                    className="ml-1 h-3.5 w-3.5 text-muted-foreground"
                                    aria-hidden="true"
                                />
                            </Button>
                        </PopoverTrigger>
                        <PopoverContent className="w-52 p-1">
                            <button
                                type="button"
                                onClick={() => {
                                    onFilter({ category_id: undefined });
                                    setCategoryOpen(false);
                                }}
                                className="flex w-full items-center justify-between rounded-sm px-2.5 py-1.5 text-sm hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
                            >
                                <span>All Categories</span>
                                {!filters.category_id && (
                                    <Check
                                        className="h-3.5 w-3.5"
                                        aria-hidden="true"
                                    />
                                )}
                            </button>
                            {categories.map((cat) => {
                                const isSelected =
                                    String(filters.category_id) ===
                                    String(cat.id);

                                return (
                                    <button
                                        key={cat.id}
                                        type="button"
                                        onClick={() => {
                                            onFilter({
                                                category_id: isSelected
                                                    ? undefined
                                                    : String(cat.id),
                                            });
                                            setCategoryOpen(false);
                                        }}
                                        className="flex w-full items-center justify-between rounded-sm px-2.5 py-1.5 text-sm capitalize hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
                                    >
                                        <span className="truncate">
                                            {cat.cat_name}
                                        </span>
                                        {isSelected && (
                                            <Check
                                                className="h-3.5 w-3.5 shrink-0"
                                                aria-hidden="true"
                                            />
                                        )}
                                    </button>
                                );
                            })}
                        </PopoverContent>
                    </Popover>
                )}

                <Popover open={stockOpen} onOpenChange={setStockOpen}>
                    <PopoverTrigger asChild>
                        <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            className={cn(
                                'h-9 border-dashed px-3',
                                selectedStock && 'border-primary/60',
                            )}
                        >
                            <Package
                                className="mr-1.5 h-3.5 w-3.5 text-muted-foreground"
                                aria-hidden="true"
                            />
                            <span>Stock</span>
                            {selectedStock && (
                                <span className="ml-1.5 rounded bg-muted px-1.5 py-0.5 text-[11px] font-medium">
                                    {stockBadgeLabels[selectedStock.value] ??
                                        selectedStock.label}
                                </span>
                            )}
                            <ChevronDown
                                className="ml-1 h-3.5 w-3.5 text-muted-foreground"
                                aria-hidden="true"
                            />
                        </Button>
                    </PopoverTrigger>
                    <PopoverContent className="w-52 p-1">
                        <button
                            type="button"
                            onClick={() => {
                                onFilter({ stock_status: undefined });
                                setStockOpen(false);
                            }}
                            className="flex w-full items-center justify-between rounded-sm px-2.5 py-1.5 text-sm hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
                        >
                            <span>All Stock</span>
                            {!filters.stock_status && (
                                <Check
                                    className="h-3.5 w-3.5"
                                    aria-hidden="true"
                                />
                            )}
                        </button>
                        {stockOptions.map((option) => {
                            const isSelected =
                                filters.stock_status === option.value;

                            return (
                                <button
                                    key={option.value}
                                    type="button"
                                    onClick={() => {
                                        onFilter({
                                            stock_status: isSelected
                                                ? undefined
                                                : option.value,
                                        });
                                        setStockOpen(false);
                                    }}
                                    className="flex w-full items-center justify-between rounded-sm px-2.5 py-1.5 text-sm hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
                                >
                                    <span>{option.label}</span>
                                    {isSelected && (
                                        <Check
                                            className="h-3.5 w-3.5"
                                            aria-hidden="true"
                                        />
                                    )}
                                </button>
                            );
                        })}
                    </PopoverContent>
                </Popover>

                <Popover open={priceOpen} onOpenChange={handlePriceOpenChange}>
                    <PopoverTrigger asChild>
                        <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            className={cn(
                                'h-9 border-dashed px-3',
                                hasPriceFilter && 'border-primary/60',
                            )}
                        >
                            <DollarSign
                                className="mr-1.5 h-3.5 w-3.5 text-muted-foreground"
                                aria-hidden="true"
                            />
                            <span>Price</span>
                            {hasPriceFilter && (
                                <span className="ml-1.5 rounded bg-muted px-1.5 py-0.5 text-[11px] font-medium tabular-nums">
                                    Active
                                </span>
                            )}
                            <ChevronDown
                                className="ml-1 h-3.5 w-3.5 text-muted-foreground"
                                aria-hidden="true"
                            />
                        </Button>
                    </PopoverTrigger>
                    <PopoverContent className="w-64 space-y-3 p-3">
                        <div className="grid grid-cols-2 gap-2">
                            <div className="space-y-1">
                                <Label htmlFor="filter-min-price" className="text-xs">
                                    Min
                                </Label>
                                <Input
                                    id="filter-min-price"
                                    type="number"
                                    min={0}
                                    placeholder="0"
                                    className="h-9 text-sm tabular-nums"
                                    value={draftMin}
                                    onChange={(e) => setDraftMin(e.target.value)}
                                />
                            </div>
                            <div className="space-y-1">
                                <Label htmlFor="filter-max-price" className="text-xs">
                                    Max
                                </Label>
                                <Input
                                    id="filter-max-price"
                                    type="number"
                                    min={0}
                                    placeholder="Any"
                                    className="h-9 text-sm tabular-nums"
                                    value={draftMax}
                                    onChange={(e) => setDraftMax(e.target.value)}
                                />
                            </div>
                        </div>
                        <div className="flex items-center justify-between gap-2">
                            <Button
                                type="button"
                                variant="ghost"
                                size="sm"
                                className="h-8 px-2 text-xs"
                                onClick={handleClearPrice}
                            >
                                Clear
                            </Button>
                            <Button
                                type="button"
                                size="sm"
                                className="h-8 px-3 text-xs"
                                onClick={handleApplyPrice}
                            >
                                Apply
                            </Button>
                        </div>
                    </PopoverContent>
                </Popover>
            </div>

            <div className="md:hidden">
                <ItemFilterSheet
                    categories={categories}
                    initialFilters={filters}
                    onFilter={onFilter}
                    onReset={onReset}
                    compactTrigger
                />
            </div>
        </>
    );
}

export function buildItemFilterChips(
    filters: ItemFilterValues & {
        is_active?: string;
        is_low_stock?: string;
    },
    categories: Category[],
    onFilter: (next: Record<string, any>) => void,
    options?: { skipCategory?: boolean },
): ActiveFilterChip[] {
    const chips: ActiveFilterChip[] = [];

    if (!options?.skipCategory && filters.category_id) {
        const cat = categories.find(
            (c) => String(c.id) === String(filters.category_id),
        );
        chips.push({
            key: 'category_id',
            label: 'Category',
            value: cat?.cat_name ?? `#${filters.category_id}`,
            onRemove: () => onFilter({ category_id: undefined }),
        });
    }

    if (filters.stock_status) {
        chips.push({
            key: 'stock_status',
            label: 'Stock',
            value:
                stockBadgeLabels[filters.stock_status] ?? filters.stock_status,
            onRemove: () => onFilter({ stock_status: undefined }),
        });
    }

    if (filters.min_price || filters.max_price) {
        const minLabel = filters.min_price
            ? formatCurrency(Number(filters.min_price))
            : 'Rp 0';
        const maxLabel = filters.max_price
            ? formatCurrency(Number(filters.max_price))
            : 'Any';

        chips.push({
            key: 'price_range',
            label: 'Price',
            value: `${minLabel} - ${maxLabel}`,
            onRemove: () =>
                onFilter({ min_price: undefined, max_price: undefined }),
        });
    }

    if (filters.is_active === '1' || filters.is_active === '0') {
        chips.push({
            key: 'is_active',
            label: 'Status',
            value: filters.is_active === '1' ? 'Active' : 'Inactive',
            onRemove: () => onFilter({ is_active: undefined }),
        });
    }

    if (filters.is_low_stock === '1') {
        chips.push({
            key: 'is_low_stock',
            label: 'Inventory',
            value: 'Low Stock',
            onRemove: () => onFilter({ is_low_stock: undefined }),
        });
    }

    return chips;
}
