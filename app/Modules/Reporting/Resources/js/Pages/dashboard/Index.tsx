import { Head, Link } from '@inertiajs/react';
import {
    AlertTriangle,
    Banknote,
    Calculator,
    RefreshCw,
    ShoppingCart,
    TrendingUp,
    XCircle,
} from 'lucide-react';
import { PaymentDistributionChart } from '@/components/charts/payment-distribution-chart';
import { RecentOrdersList } from '@/components/charts/recent-orders-list';
import { RevenueTrendChart } from '@/components/charts/revenue-trend-chart';
import { TopItemsList } from '@/components/charts/top-items-list';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { useDashboardChart } from '@/hooks/use-dashboard-chart';
import { usePermission } from '@/hooks/use-permission';
import { formatCurrency, formatNumber } from '@/lib/format-utils';
import { dashboard } from '@/routes';
import type { PeriodType } from '@/types/chart';

interface Stats {
    todayRevenue: number;
    thisMonthRevenue: number;
    totalOrdersToday: number;
    averageRevenue: number;
    lowStockCount: number;
    outOfStockCount: number;
}

interface DashboardProps {
    stats: Stats;
}

const PERIODS: Array<{ value: PeriodType; label: string }> = [
    { value: 'daily', label: 'Today' },
    { value: 'weekly', label: 'This Week' },
    { value: 'monthly', label: 'This Month' },
    { value: 'yearly', label: 'This Year' },
];

export default function Dashboard({ stats }: DashboardProps) {
    const chartHook = useDashboardChart();
    const { hasPermission } = usePermission();

    if (!stats) {
        return (
            <div className="flex h-full items-center justify-center p-8">
                <p className="text-muted-foreground">
                    Dashboard statistics could not be loaded. Refresh the page
                    to try again.
                </p>
            </div>
        );
    }

    const canAccessCashier = hasPermission('pos.access');
    const canViewItems = hasPermission('item.view');

    const dateRangeLabel = chartHook.data?.meta
        ? chartHook.data.meta.from === chartHook.data.meta.to
            ? chartHook.data.meta.from
            : `${chartHook.data.meta.from} to ${chartHook.data.meta.to}`
        : 'Real-time store overview';

    const statCards = [
        {
            title: chartHook.data ? 'Total Revenue' : "Today's Revenue",
            value: formatCurrency(
                chartHook.data?.summary?.totalRevenue ?? stats.todayRevenue,
            ),
            icon: Banknote,
            description: chartHook.data
                ? 'Paid revenue in selected period'
                : 'Paid revenue collected today',
        },
        {
            title: 'Total Orders',
            value: formatNumber(
                chartHook.data?.summary?.totalOrders ??
                    stats.totalOrdersToday ??
                    0,
            ),
            icon: ShoppingCart,
            description: chartHook.data
                ? 'Paid orders in selected period'
                : 'Paid orders today',
        },
        {
            title: 'Average Order Value',
            value: formatCurrency(
                chartHook.data?.summary?.avgOrderValue ?? stats.averageRevenue,
            ),
            icon: Calculator,
            description: chartHook.data
                ? 'Average paid order in selected period'
                : 'Average paid revenue per order',
        },
        {
            title: 'Monthly Revenue',
            value: formatCurrency(stats.thisMonthRevenue),
            icon: TrendingUp,
            description: 'Month-to-date paid revenue',
        },
    ];

    return (
        <>
            <Head title="Dashboard" />
            <div className="flex h-full flex-1 flex-col gap-5 overflow-x-auto rounded-xl p-4 md:p-6">
                <div className="flex flex-col gap-4 xl:flex-row xl:items-center xl:justify-between">
                    <div className="min-w-0">
                        <h1 className="font-heading text-2xl font-bold tracking-tight text-foreground">
                            Dashboard
                        </h1>
                        <p className="mt-0.5 font-mono text-xs text-muted-foreground tabular-nums">
                            {dateRangeLabel}
                        </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                        <div
                            role="group"
                            aria-label="Analytics period"
                            className="flex flex-wrap gap-1 rounded-lg bg-muted p-1"
                        >
                            {PERIODS.map((p) => {
                                const isActive = chartHook.period === p.value;

                                return (
                                    <button
                                        key={p.value}
                                        type="button"
                                        aria-pressed={isActive}
                                        onClick={() =>
                                            chartHook.setPeriod(p.value)
                                        }
                                        className={`min-h-10 rounded-md px-3 py-1.5 text-xs font-medium transition-colors focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none motion-reduce:transition-none ${
                                            isActive
                                                ? 'bg-primary text-primary-foreground shadow-sm'
                                                : 'text-zinc-600 hover:text-foreground dark:text-zinc-300'
                                        }`}
                                    >
                                        {p.label}
                                    </button>
                                );
                            })}
                        </div>

                        <Button
                            type="button"
                            variant="outline"
                            size="icon"
                            className="h-10 w-10 shrink-0"
                            onClick={chartHook.refetch}
                            disabled={chartHook.loading}
                            aria-label="Refresh dashboard analytics"
                        >
                            <RefreshCw
                                className={`size-4 ${chartHook.loading ? 'animate-spin' : ''}`}
                                aria-hidden="true"
                            />
                        </Button>

                        {canAccessCashier && (
                            <Button
                                asChild
                                className="min-h-10 shrink-0 gap-2"
                            >
                                <Link href="/cashier">
                                    <ShoppingCart
                                        className="size-4"
                                        aria-hidden="true"
                                    />
                                    Open Cashier
                                </Link>
                            </Button>
                        )}
                    </div>
                </div>

                {chartHook.error && (
                    <Alert variant="destructive">
                        <AlertTriangle
                            className="size-4"
                            aria-hidden="true"
                        />
                        <AlertTitle>Analytics Unavailable</AlertTitle>
                        <AlertDescription className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                            <span>{chartHook.error}</span>
                            <Button
                                type="button"
                                variant="outline"
                                size="sm"
                                className="w-fit gap-2"
                                onClick={chartHook.refetch}
                            >
                                <RefreshCw
                                    className="size-3.5"
                                    aria-hidden="true"
                                />
                                Retry
                            </Button>
                        </AlertDescription>
                    </Alert>
                )}

                {stats.lowStockCount > 0 && (
                    <Alert className="border-amber-200 bg-amber-50 text-amber-900 dark:border-amber-800/60 dark:bg-amber-950/30 dark:text-amber-200">
                        <AlertTriangle
                            className="size-4 text-amber-700 dark:text-amber-300"
                            aria-hidden="true"
                        />
                        <AlertTitle className="font-semibold">
                            Low Stock Warning
                        </AlertTitle>
                        <AlertDescription className="flex flex-col gap-2 text-amber-900/90 sm:flex-row sm:items-center sm:justify-between dark:text-amber-200/90">
                            <span>
                                <span className="font-mono font-semibold tabular-nums">
                                    {stats.lowStockCount}
                                </span>{' '}
                                items have reached the minimum stock level.
                            </span>
                            {canViewItems && (
                                <Button
                                    asChild
                                    variant="outline"
                                    size="sm"
                                    className="w-fit border-amber-300 bg-transparent text-amber-900 hover:bg-amber-100 dark:border-amber-700 dark:text-amber-200 dark:hover:bg-amber-900/40"
                                >
                                    <Link href="/items?stock_status=low_stock">
                                        Review Low Stock
                                    </Link>
                                </Button>
                            )}
                        </AlertDescription>
                    </Alert>
                )}

                {stats.outOfStockCount > 0 && (
                    <Alert className="border-red-200 bg-red-50 text-red-900 dark:border-red-800/60 dark:bg-red-950/30 dark:text-red-200">
                        <XCircle
                            className="size-4 text-red-700 dark:text-red-300"
                            aria-hidden="true"
                        />
                        <AlertTitle className="font-semibold">
                            Out of Stock
                        </AlertTitle>
                        <AlertDescription className="flex flex-col gap-2 text-red-900/90 sm:flex-row sm:items-center sm:justify-between dark:text-red-200/90">
                            <span>
                                <span className="font-mono font-semibold tabular-nums">
                                    {stats.outOfStockCount}
                                </span>{' '}
                                items are out of stock and disabled in the
                                cashier catalog.
                            </span>
                            {canViewItems && (
                                <Button
                                    asChild
                                    variant="outline"
                                    size="sm"
                                    className="w-fit border-red-300 bg-transparent text-red-900 hover:bg-red-100 dark:border-red-700 dark:text-red-200 dark:hover:bg-red-900/40"
                                >
                                    <Link href="/items?stock_status=out_of_stock">
                                        Review Out of Stock
                                    </Link>
                                </Button>
                            )}
                        </AlertDescription>
                    </Alert>
                )}

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
                    {statCards.map((stat) => (
                        <Card
                            key={stat.title}
                            className="surface-ring overflow-hidden border border-border bg-card"
                        >
                            <CardHeader className="flex flex-row items-center justify-between pb-2">
                                <CardTitle className="text-sm font-medium text-muted-foreground">
                                    {stat.title}
                                </CardTitle>
                                <div className="rounded-md border border-border bg-muted p-2 text-foreground">
                                    <stat.icon
                                        className="size-4"
                                        aria-hidden="true"
                                    />
                                </div>
                            </CardHeader>
                            <CardContent>
                                {chartHook.loading ? (
                                    <div className="space-y-2">
                                        <Skeleton className="h-8 w-[120px]" />
                                        <Skeleton className="h-3 w-[150px]" />
                                    </div>
                                ) : (
                                    <>
                                        <div className="font-mono text-2xl font-bold tracking-tight tabular-nums">
                                            {stat.value}
                                        </div>
                                        <p className="mt-1 text-xs text-muted-foreground">
                                            {stat.description}
                                        </p>
                                    </>
                                )}
                            </CardContent>
                        </Card>
                    ))}
                </div>

                <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
                    <RevenueTrendChart
                        data={chartHook.data?.trendData ?? []}
                        period={chartHook.period}
                        summary={chartHook.data?.summary}
                        loading={chartHook.loading}
                    />
                    <PaymentDistributionChart
                        data={chartHook.data?.paymentDistribution ?? []}
                        loading={chartHook.loading}
                    />
                    <TopItemsList
                        items={chartHook.data?.topItems ?? []}
                        loading={chartHook.loading}
                    />
                    <RecentOrdersList
                        orders={chartHook.data?.recentOrders ?? []}
                        loading={chartHook.loading}
                    />
                </div>
            </div>
        </>
    );
}

Dashboard.layout = {
    breadcrumbs: [
        {
            title: 'Dashboard',
            href: dashboard(),
        },
    ],
};
