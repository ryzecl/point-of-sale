import { Head, router } from '@inertiajs/react';
import {
    AlertTriangle,
    Package,
    PackageCheck,
    PackageX,
    XCircle,
} from 'lucide-react';
import { ActiveFilterChips } from '@/components/active-filter-chips';
import {
    buildItemFilterChips,
    ItemFiltersBar,
} from '@/components/item-filters-bar';
import { DataTable } from '@/components/ui/data-table';
import { useFilter } from '@/hooks/use-filter';
import { usePermission } from '@/hooks/use-permission';
import { cn } from '@/lib/utils';
import type { Category, Item } from '@/types';
import { columns } from './columns';
import FormItem from './components/FormItem';

interface IndexProps {
    items: {
        data: Item[];
        links: any;
        meta: {
            current_page: number;
            last_page: number;
            from: number;
            to: number;
            total: number;
            per_page: number;
        };
    };
    categories: { data: Category[] };
    filters?: {
        search?: string;
        category_id?: string;
        min_price?: string;
        max_price?: string;
        stock_status?: string;
        is_active?: string;
        is_low_stock?: string;
        perPage?: string;
    };
    stats: {
        totalItemStats: number;
        total: number;
        active: number;
        inactive: number;
        low_stock: number;
        out_of_stock: number;
    };
}

export default function Index({
    items,
    categories,
    stats,
    filters = {},
}: IndexProps) {
    const { hasPermission } = usePermission();
    const canCreate = hasPermission('item.create');
    const canUpdate = hasPermission('item.update');
    const canDelete = hasPermission('item.delete');
    const itemColumns = columns(categories.data, canUpdate, canDelete);

    const { search, setSearch, handleReset, applyFilters } = useFilter({
        routeName: '/items',
        initialFilters: filters,
    });

    const handlePageChange = (page: number) => {
        router.get(
            '/items',
            { ...filters, page },
            { preserveState: true, replace: true },
        );
    };

    const handlePerPageChange = (perPage: number) => {
        router.get(
            '/items',
            { ...filters, perPage, page: 1 },
            { preserveState: true, replace: true },
        );
    };

    const selectedCategory = categories.data.find(
        (c) => c.id.toString() === filters.category_id,
    );

    const isLowStockActive =
        filters.stock_status === 'low_stock' || filters.is_low_stock === '1';
    const isOutOfStockActive = filters.stock_status === 'out_of_stock';

    const filterCards = [
        {
            label: 'Total Menu',
            badge: selectedCategory?.cat_name,
            value: stats.total,
            hint:
                stats.total === stats.totalItemStats
                    ? 'All catalog items'
                    : `Filtered of ${stats.totalItemStats} total`,
            icon: Package,
            active:
                !filters.is_active &&
                !filters.is_low_stock &&
                !filters.stock_status,
            onClick: () =>
                applyFilters({
                    is_active: undefined,
                    is_low_stock: undefined,
                    stock_status: undefined,
                }),
        },
        {
            label: 'Active Menu',
            value: stats.active,
            hint: 'Visible in cashier',
            icon: PackageCheck,
            active: filters.is_active === '1',
            onClick: () =>
                applyFilters({
                    is_active: filters.is_active === '1' ? undefined : '1',
                    is_low_stock: undefined,
                    stock_status: undefined,
                }),
        },
        {
            label: 'Inactive Menu',
            value: stats.inactive,
            hint: 'Hidden from cashier',
            icon: PackageX,
            active: filters.is_active === '0',
            onClick: () =>
                applyFilters({
                    is_active: filters.is_active === '0' ? undefined : '0',
                    is_low_stock: undefined,
                    stock_status: undefined,
                }),
        },
        {
            label: 'Low Stock',
            value: stats.low_stock,
            hint: 'Above 0, at minimum',
            icon: AlertTriangle,
            active: isLowStockActive,
            onClick: () =>
                applyFilters({
                    stock_status: isLowStockActive ? undefined : 'low_stock',
                    is_low_stock: undefined,
                    is_active: undefined,
                }),
        },
        {
            label: 'Out of Stock',
            value: stats.out_of_stock,
            hint: 'Zero stock remaining',
            icon: XCircle,
            active: isOutOfStockActive,
            onClick: () =>
                applyFilters({
                    stock_status: isOutOfStockActive
                        ? undefined
                        : 'out_of_stock',
                    is_low_stock: undefined,
                    is_active: undefined,
                }),
        },
    ];

    return (
        <>
            <Head title="Product Catalog" />
            <div className="container mx-auto">
                <header className="flex flex-col gap-4 border-b border-border px-5 py-5 sm:flex-row sm:items-end sm:justify-between">
                    <div>
                        <p className="font-mono text-xs font-semibold tracking-[0.12em] text-muted-foreground uppercase">
                            Catalog
                        </p>
                        <h1 className="mt-1 font-heading text-2xl font-semibold tracking-tight sm:text-3xl">
                            Products &amp; stock
                        </h1>
                        <p className="mt-1 max-w-2xl text-sm leading-6 text-muted-foreground">
                            Manage what customers can order and keep
                            availability in sync with the shelf.
                        </p>
                    </div>
                    <div className="text-sm text-zinc-600 dark:text-zinc-300">
                        {stats.active} active of {stats.totalItemStats} products
                    </div>
                </header>
                <div className="grid grid-cols-2 gap-3 p-5 sm:grid-cols-3 lg:grid-cols-5">
                    {filterCards.map((card) => (
                        <button
                            key={card.label}
                            type="button"
                            onClick={card.onClick}
                            aria-pressed={card.active}
                            className={cn(
                                'flex flex-col gap-2 rounded-xl border bg-card p-4 text-left surface-ring transition-colors hover:bg-muted/50 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none',
                                card.active
                                    ? 'border-primary ring-2 ring-ring/40'
                                    : 'border-border',
                            )}
                        >
                            <div className="flex w-full items-center justify-between gap-2">
                                <span className="inline-flex min-w-0 items-center gap-1.5 text-xs font-medium text-muted-foreground">
                                    <span>{card.label}</span>
                                    {card.badge && (
                                        <span className="truncate rounded-full bg-muted px-2 py-0.5 text-[10px] font-semibold text-foreground uppercase">
                                            {card.badge}
                                        </span>
                                    )}
                                </span>
                                <card.icon
                                    className="h-4 w-4 shrink-0 text-muted-foreground"
                                    aria-hidden="true"
                                />
                            </div>
                            <span className="text-2xl font-bold text-foreground tabular-nums">
                                {card.value}
                            </span>
                            <span className="text-xs text-muted-foreground">
                                {card.hint}
                            </span>
                        </button>
                    ))}
                </div>

                <DataTable
                    columns={itemColumns}
                    data={items.data}
                    searchPlaceholder="Search menu…"
                    searchValue={search}
                    onSearch={setSearch}
                    meta={items.meta}
                    onPageChange={handlePageChange}
                    onPerPageChange={handlePerPageChange}
                    filtersBar={
                        <ItemFiltersBar
                            categories={categories.data}
                            filters={filters}
                            onFilter={applyFilters}
                            onReset={handleReset}
                        />
                    }
                    activeFilters={
                        <ActiveFilterChips
                            chips={buildItemFilterChips(
                                filters,
                                categories.data,
                                applyFilters,
                            )}
                            onResetAll={handleReset}
                        />
                    }
                    toolbar={
                        canCreate ? (
                            <FormItem categories={categories.data} />
                        ) : undefined
                    }
                />
            </div>
        </>
    );
}

Index.layout = {
    breadcrumbs: [{ title: 'Product Catalog', href: '/items' }],
};
