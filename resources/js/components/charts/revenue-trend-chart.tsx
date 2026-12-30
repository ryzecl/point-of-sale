import { Link } from '@inertiajs/react';
import { useMemo, useState } from 'react';
import { Area, AreaChart, CartesianGrid, XAxis, YAxis } from 'recharts';
import { Button } from '@/components/ui/button';
import {
    Card,
    CardContent,
    CardDescription,
    CardHeader,
    CardTitle,
} from '@/components/ui/card';
import type { ChartConfig } from '@/components/ui/chart';
import {
    ChartContainer,
    ChartTooltip,
    ChartTooltipContent,
} from '@/components/ui/chart';
import { Skeleton } from '@/components/ui/skeleton';
import {
    formatCompactNumber,
    formatCurrency,
    formatNumber,
} from '@/lib/format-utils';
import type { ChartSummary, PeriodType, TrendDataPoint } from '@/types/chart';

interface Props {
    data: TrendDataPoint[];
    period: PeriodType;
    summary?: ChartSummary;
    loading?: boolean;
}

type MetricKey = 'revenue' | 'orders';

const chartConfig = {
    revenue: {
        label: 'Revenue',
        color: 'var(--chart-2)',
    },
    orders: {
        label: 'Orders',
        color: 'var(--chart-1)',
    },
} satisfies ChartConfig;

const PERIOD_SUBTITLES: Record<PeriodType, string> = {
    daily: 'Hourly paid performance for today',
    weekly: 'Daily paid performance for this week',
    monthly: 'Daily paid performance for this month',
    yearly: 'Monthly paid performance for this year',
};

export function RevenueTrendChart({
    data,
    period,
    summary,
    loading,
}: Props) {
    const [activeMetric, setActiveMetric] = useState<MetricKey>('revenue');

    const totals = useMemo(() => {
        if (summary) {
            return {
                revenue: summary.totalRevenue,
                orders: summary.totalOrders,
            };
        }

        return data.reduce(
            (acc, point) => ({
                revenue: acc.revenue + point.revenue,
                orders: acc.orders + point.orders,
            }),
            { revenue: 0, orders: 0 },
        );
    }, [data, summary]);

    const hasActivity = useMemo(
        () => data.some((point) => point.revenue > 0 || point.orders > 0),
        [data],
    );

    const activeColor = `var(--color-${activeMetric})`;

    return (
        <Card className="surface-ring col-span-full overflow-hidden border border-border bg-card py-0 lg:col-span-8">
            <CardHeader className="flex flex-col items-stretch border-b border-border p-0 sm:flex-row">
                <div className="flex flex-1 flex-col justify-center gap-1 px-6 py-4">
                    <CardTitle className="text-lg font-semibold">
                        Revenue &amp; Orders Trend
                    </CardTitle>
                    <CardDescription>
                        {PERIOD_SUBTITLES[period]}
                    </CardDescription>
                </div>

                <div className="flex border-t border-border sm:border-t-0">
                    {(['revenue', 'orders'] as const).map((metric) => {
                        const isActive = activeMetric === metric;
                        const label =
                            metric === 'revenue' ? 'Revenue' : 'Orders';
                        const displayValue =
                            metric === 'revenue'
                                ? formatCurrency(totals.revenue)
                                : formatNumber(totals.orders);

                        return (
                            <button
                                key={metric}
                                type="button"
                                aria-pressed={isActive}
                                onClick={() => setActiveMetric(metric)}
                                className={`flex min-h-11 flex-1 flex-col justify-center gap-1 border-l border-border px-5 py-3 text-left transition-colors first:border-l-0 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none focus-visible:ring-inset sm:min-w-[140px] sm:first:border-l sm:px-6 ${
                                    isActive
                                        ? 'bg-muted/60 text-foreground'
                                        : 'text-zinc-600 hover:bg-muted/30 hover:text-foreground dark:text-zinc-300'
                                }`}
                            >
                                <span className="text-xs font-medium">
                                    {label}
                                </span>
                                {loading ? (
                                    <Skeleton className="h-6 w-24" />
                                ) : (
                                    <span className="font-mono text-lg leading-none font-bold text-foreground tabular-nums sm:text-xl">
                                        {displayValue}
                                    </span>
                                )}
                            </button>
                        );
                    })}
                </div>
            </CardHeader>

            <CardContent className="px-2 pt-6 pb-6 sm:px-6">
                {loading ? (
                    <div role="status" className="space-y-3 px-4 sm:px-0">
                        <span className="sr-only">
                            Loading revenue trend chart…
                        </span>
                        <Skeleton className="h-[300px] w-full rounded-lg" />
                    </div>
                ) : !hasActivity ? (
                    <div className="flex h-[300px] flex-col items-center justify-center gap-3 rounded-lg border border-dashed border-border p-6 text-center">
                        <div>
                            <p className="text-sm font-medium text-foreground">
                                No paid orders in this period
                            </p>
                            <p className="mt-1 text-xs text-muted-foreground">
                                Complete an order in Cashier or switch to a
                                wider date range.
                            </p>
                        </div>
                        <Button asChild variant="outline" size="sm">
                            <Link href="/cashier">Open Cashier</Link>
                        </Button>
                    </div>
                ) : (
                    <ChartContainer
                        config={chartConfig}
                        className="aspect-auto h-[300px] w-full"
                    >
                        <AreaChart
                            accessibilityLayer
                            data={data}
                            margin={{ top: 8, right: 12, left: 4, bottom: 4 }}
                        >
                            <defs>
                                <linearGradient
                                    id="fillActiveMetric"
                                    x1="0"
                                    y1="0"
                                    x2="0"
                                    y2="1"
                                >
                                    <stop
                                        offset="5%"
                                        stopColor={activeColor}
                                        stopOpacity={0.35}
                                    />
                                    <stop
                                        offset="95%"
                                        stopColor={activeColor}
                                        stopOpacity={0.02}
                                    />
                                </linearGradient>
                            </defs>
                            <CartesianGrid vertical={false} />
                            <XAxis
                                dataKey="label"
                                tickLine={false}
                                axisLine={false}
                                tickMargin={8}
                                minTickGap={24}
                            />
                            <YAxis
                                tickLine={false}
                                axisLine={false}
                                tickMargin={8}
                                width={56}
                                allowDecimals={false}
                                tickFormatter={(value: number) =>
                                    activeMetric === 'revenue'
                                        ? formatCompactNumber(value)
                                        : formatNumber(value)
                                }
                            />
                            <ChartTooltip
                                cursor={false}
                                content={
                                    <ChartTooltipContent
                                        indicator="dot"
                                        formatter={(value, name) => (
                                            <div className="flex flex-1 items-center justify-between gap-4 leading-none">
                                                <span className="text-muted-foreground">
                                                    {name === 'revenue'
                                                        ? 'Revenue'
                                                        : 'Orders'}
                                                </span>
                                                <span className="font-mono font-medium text-foreground tabular-nums">
                                                    {name === 'revenue'
                                                        ? formatCurrency(
                                                              Number(value),
                                                          )
                                                        : `${formatNumber(Number(value))} trx`}
                                                </span>
                                            </div>
                                        )}
                                    />
                                }
                            />
                            <Area
                                dataKey={activeMetric}
                                type="monotone"
                                fill="url(#fillActiveMetric)"
                                stroke={activeColor}
                                strokeWidth={2}
                                activeDot={{ r: 5 }}
                            />
                        </AreaChart>
                    </ChartContainer>
                )}
            </CardContent>
        </Card>
    );
}
