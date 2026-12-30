import { Head, router, usePage } from '@inertiajs/react';
import {
    CheckCircle2,
    ChefHat,
    Clock,
    ShoppingBag,
    Truck,
    XCircle,
} from 'lucide-react';
import { ActiveFilterChips } from '@/components/active-filter-chips';
import { DataTable } from '@/components/ui/data-table';
import { useFilter } from '@/hooks/use-filter';
import { cn } from '@/lib/utils';
import type { Order, PublicAppSettings } from '@/types';
import { columns } from './columns';
import {
    buildOrderFilterChips,
    OrderFiltersBar,
} from './components/OrderFiltersBar';

interface IndexProps {
    orders: {
        data: Order[];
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
    filters?: {
        search?: string;
        status?: string;
        perPage?: string;
        date_from?: string;
        date_to?: string;
        payment_method?: string;
    };
    stats: {
        totalOrderStats: number;
        total: number;
        pending: number;
        settlement: number;
        cooked: number;
        served: number;
        cancel: number;
    };
}

export default function Index({ orders, filters = {}, stats }: IndexProps) {
    const { auth, appSettings } = usePage<{
        auth: { roles: string[] };
        appSettings?: PublicAppSettings;
    }>().props;
    const kitchenEnabled = appSettings?.modules?.kitchen_workflow ?? true;
    const showCookedCard = kitchenEnabled || stats.cooked > 0;

    const { search, setSearch, applyFilters } = useFilter({
        routeName: '/orders',
        initialFilters: filters,
    });

    const handlePageChange = (page: number) => {
        router.get(
            '/orders',
            { ...filters, page },
            { preserveState: true, replace: true },
        );
    };

    const handlePerPageChange = (perPage: number) => {
        router.get(
            '/orders',
            { ...filters, perPage, page: 1 },
            { preserveState: true, replace: true },
        );
    };

    const handleReset = () => {
        applyFilters({
            status: undefined,
            date_from: undefined,
            date_to: undefined,
            payment_method: undefined,
        });
    };

    const isCancelledActive =
        filters.status === 'cancel,expire' ||
        filters.status === 'cancel' ||
        filters.status === 'expire';

    const allCards = [
        {
            label: 'Total Orders',
            value: stats.total,
            hint:
                stats.total === stats.totalOrderStats
                    ? 'All recorded orders'
                    : `Filtered of ${stats.totalOrderStats} total`,
            icon: ShoppingBag,
            active: !filters.status,
            visible: true,
            onClick: () => applyFilters({ status: undefined }),
        },
        {
            label: 'Pending',
            value: stats.pending,
            hint: 'Waiting for payment',
            icon: Clock,
            active: filters.status === 'pending',
            visible: true,
            onClick: () =>
                applyFilters({
                    status:
                        filters.status === 'pending' ? undefined : 'pending',
                }),
        },
        {
            label: 'Settled',
            value: stats.settlement,
            hint: 'Payment confirmed',
            icon: CheckCircle2,
            active: filters.status === 'settlement',
            visible: true,
            onClick: () =>
                applyFilters({
                    status:
                        filters.status === 'settlement'
                            ? undefined
                            : 'settlement',
                }),
        },
        {
            label: 'Cooked',
            value: stats.cooked,
            hint: 'Ready from kitchen',
            icon: ChefHat,
            active: filters.status === 'cooked',
            visible: showCookedCard,
            onClick: () =>
                applyFilters({
                    status: filters.status === 'cooked' ? undefined : 'cooked',
                }),
        },
        {
            label: 'Served',
            value: stats.served,
            hint: 'Delivered to table',
            icon: Truck,
            active: filters.status === 'served',
            visible: true,
            onClick: () =>
                applyFilters({
                    status: filters.status === 'served' ? undefined : 'served',
                }),
        },
        {
            label: 'Cancelled',
            value: stats.cancel,
            hint: 'Cancelled or expired',
            icon: XCircle,
            active: isCancelledActive,
            visible: true,
            onClick: () =>
                applyFilters({
                    status: isCancelledActive ? undefined : 'cancel,expire',
                }),
        },
    ];

    const filterCards = allCards.filter((card) => card.visible);

    return (
        <>
            <Head title="Order Management" />
            <div className="container mx-auto">
                <div
                    className={cn(
                        'grid grid-cols-2 gap-3 p-5 md:grid-cols-3',
                        showCookedCard ? 'xl:grid-cols-6' : 'xl:grid-cols-5',
                    )}
                >
                    {filterCards.map((card) => (
                        <button
                            key={card.label}
                            type="button"
                            onClick={card.onClick}
                            aria-pressed={card.active}
                            className={cn(
                                'surface-ring flex flex-col gap-2 rounded-xl border bg-card p-4 text-left transition-colors hover:bg-muted/50 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none',
                                card.active
                                    ? 'border-primary ring-2 ring-ring/40'
                                    : 'border-border',
                            )}
                        >
                            <div className="flex w-full items-center justify-between gap-2">
                                <span className="text-xs font-medium text-muted-foreground">
                                    {card.label}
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
                    columns={columns(auth.roles)}
                    data={orders.data}
                    searchPlaceholder="Search order code…"
                    searchValue={search}
                    onSearch={setSearch}
                    meta={orders.meta}
                    onPageChange={handlePageChange}
                    onPerPageChange={handlePerPageChange}
                    filtersBar={
                        <OrderFiltersBar
                            filters={filters}
                            onFilter={applyFilters}
                            onReset={handleReset}
                        />
                    }
                    activeFilters={
                        <ActiveFilterChips
                            chips={buildOrderFilterChips(filters, applyFilters)}
                            onResetAll={handleReset}
                        />
                    }
                />
            </div>
        </>
    );
}

Index.layout = {
    breadcrumbs: [{ title: 'Order Management', href: '/orders' }],
};
