import { Head } from '@inertiajs/react';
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
import { formatCurrency } from '@/lib/format-utils';
import { dashboard } from '@/routes';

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

export default function Dashboard({ stats }: DashboardProps) {
    const chartHook = useDashboardChart();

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

    const statCards = [
        {
            title: 'Total Orders',
            value: (
                chartHook.data?.summary?.totalOrders ??
                stats.totalOrdersToday ??
                0
            ).toString(),
            icon: ShoppingCart,
            description: chartHook.data
                ? 'Paid orders in selected period'
                : 'Paid orders today',
        },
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
            title: 'Monthly Revenue',
            value: formatCurrency(stats.thisMonthRevenue),
            icon: TrendingUp,
            description: 'Paid revenue this month',
        },
        {
            title: 'Average Revenue',
            value: formatCurrency(
                chartHook.data?.summary?.avgOrderValue ?? stats.averageRevenue,
            ),
            icon: Calculator,
            description: chartHook.data
                ? 'Average order value in selected period'
                : 'Average paid revenue per order',
        },
    ];

    return (
        <>
            <Head title="Dashboard" />
            <div className="flex h-full flex-1 flex-col gap-4 overflow-x-auto rounded-xl p-4">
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
                        <AlertDescription className="text-amber-900/90 dark:text-amber-200/90">
                            <span className="tabular-nums">
                                {stats.lowStockCount}
                            </span>{' '}
                            items have reached the minimum stock level. Review
                            Menu inventory to restock.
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
                        <AlertDescription className="text-red-900/90 dark:text-red-200/90">
                            <span className="tabular-nums">
                                {stats.outOfStockCount}
                            </span>{' '}
                            items are out of stock and disabled in the cashier
                            catalog.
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
                                        <div className="text-2xl font-bold tracking-tight tabular-nums">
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
                        onPeriodChange={chartHook.setPeriod}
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
