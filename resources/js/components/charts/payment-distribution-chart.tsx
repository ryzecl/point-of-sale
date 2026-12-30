import { useMemo } from 'react';
import { Label, Pie, PieChart } from 'recharts';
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
import { formatCurrency, formatNumber } from '@/lib/format-utils';
import type { PaymentDistItem } from '@/types/chart';

interface Props {
    data: PaymentDistItem[];
    loading?: boolean;
}

const chartConfig = {
    total: {
        label: 'Revenue',
    },
    cash: {
        label: 'Cash',
        color: 'var(--chart-2)',
    },
    transfer: {
        label: 'Transfer / QRIS',
        color: 'var(--chart-1)',
    },
    other: {
        label: 'Other',
        color: 'var(--chart-3)',
    },
} satisfies ChartConfig;

const LABELS: Record<string, string> = {
    cash: 'Cash',
    transfer: 'Transfer / QRIS',
};

function getMethodColor(method: string): string {
    if (method === 'cash') {
        return 'var(--color-cash)';
    }

    if (method === 'transfer') {
        return 'var(--color-transfer)';
    }

    return 'var(--color-other)';
}

export function PaymentDistributionChart({ data, loading }: Props) {
    const chartData = useMemo(
        () =>
            data.map((item) => ({
                ...item,
                fill: getMethodColor(item.method),
            })),
        [data],
    );

    const totalRevenue = useMemo(
        () => data.reduce((sum, item) => sum + item.total, 0),
        [data],
    );

    const totalOrders = useMemo(
        () => data.reduce((sum, item) => sum + item.count, 0),
        [data],
    );

    return (
        <Card className="surface-ring col-span-full flex flex-col border border-border bg-card lg:col-span-4">
            <CardHeader className="pb-2">
                <CardTitle className="text-lg font-semibold">
                    Payment Methods
                </CardTitle>
                <CardDescription>
                    Revenue share by payment method
                </CardDescription>
            </CardHeader>
            <CardContent className="flex flex-1 flex-col justify-between gap-4 pt-2">
                {loading ? (
                    <div
                        role="status"
                        className="flex flex-1 flex-col items-center justify-center gap-6 py-4"
                    >
                        <span className="sr-only">
                            Loading payment method breakdown…
                        </span>
                        <Skeleton className="h-[180px] w-[180px] rounded-full" />
                        <div className="w-full space-y-2.5">
                            <Skeleton className="h-5 w-full" />
                            <Skeleton className="h-5 w-full" />
                        </div>
                    </div>
                ) : chartData.length === 0 ? (
                    <div className="flex h-[240px] flex-col items-center justify-center rounded-lg border border-dashed border-border p-4 text-center">
                        <p className="text-sm font-medium text-foreground">
                            No paid transactions in this period
                        </p>
                        <p className="mt-1 text-xs text-muted-foreground">
                            Complete an order in Cashier to see payment method
                            splits.
                        </p>
                    </div>
                ) : (
                    <>
                        <ChartContainer
                            config={chartConfig}
                            className="mx-auto aspect-square max-h-[220px] w-full"
                        >
                            <PieChart accessibilityLayer>
                                <ChartTooltip
                                    cursor={false}
                                    content={
                                        <ChartTooltipContent
                                            hideLabel
                                            formatter={(value, name) => {
                                                const key = String(name);
                                                const label =
                                                    LABELS[key] ?? key;

                                                return (
                                                    <div className="flex flex-1 items-center justify-between gap-4 leading-none">
                                                        <span className="text-muted-foreground">
                                                            {label}
                                                        </span>
                                                        <span className="font-mono font-medium text-foreground tabular-nums">
                                                            {formatCurrency(
                                                                Number(value),
                                                            )}
                                                        </span>
                                                    </div>
                                                );
                                            }}
                                        />
                                    }
                                />
                                <Pie
                                    data={chartData}
                                    dataKey="total"
                                    nameKey="method"
                                    innerRadius={60}
                                    outerRadius={84}
                                    strokeWidth={4}
                                    paddingAngle={2}
                                >
                                    <Label
                                        content={({ viewBox }) => {
                                            if (
                                                viewBox &&
                                                'cx' in viewBox &&
                                                'cy' in viewBox
                                            ) {
                                                return (
                                                    <text
                                                        x={viewBox.cx}
                                                        y={viewBox.cy}
                                                        textAnchor="middle"
                                                        dominantBaseline="middle"
                                                    >
                                                        <tspan
                                                            x={viewBox.cx}
                                                            y={viewBox.cy}
                                                            className="fill-foreground font-mono text-2xl font-bold tabular-nums"
                                                        >
                                                            {formatNumber(
                                                                totalOrders,
                                                            )}
                                                        </tspan>
                                                        <tspan
                                                            x={viewBox.cx}
                                                            y={
                                                                (viewBox.cy ||
                                                                    0) + 20
                                                            }
                                                            className="fill-muted-foreground text-xs"
                                                        >
                                                            Paid Orders
                                                        </tspan>
                                                    </text>
                                                );
                                            }

                                            return null;
                                        }}
                                    />
                                </Pie>
                            </PieChart>
                        </ChartContainer>

                        <div className="space-y-3 border-t border-border pt-4">
                            {chartData.map((item) => {
                                const sharePct =
                                    totalRevenue > 0
                                        ? (
                                              (item.total / totalRevenue) *
                                              100
                                          ).toFixed(1)
                                        : '0.0';

                                return (
                                    <div
                                        key={item.method}
                                        className="flex items-center justify-between gap-3"
                                    >
                                        <div className="flex min-w-0 items-center gap-2">
                                            <span
                                                className="h-2.5 w-2.5 shrink-0 rounded-[2px]"
                                                aria-hidden="true"
                                                style={{
                                                    backgroundColor: item.fill,
                                                }}
                                            />
                                            <div className="min-w-0">
                                                <p className="truncate text-sm font-medium text-foreground">
                                                    {LABELS[item.method] ??
                                                        item.method}
                                                </p>
                                                <p className="text-xs text-muted-foreground tabular-nums">
                                                    {formatNumber(item.count)}{' '}
                                                    trx
                                                </p>
                                            </div>
                                        </div>
                                        <div className="shrink-0 text-right tabular-nums">
                                            <p className="font-mono text-sm font-semibold text-foreground">
                                                {sharePct}%
                                            </p>
                                            <p className="font-mono text-xs text-muted-foreground">
                                                {formatCurrency(item.total)}
                                            </p>
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                    </>
                )}
            </CardContent>
        </Card>
    );
}
