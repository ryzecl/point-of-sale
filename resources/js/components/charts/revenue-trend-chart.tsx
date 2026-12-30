import {
    Area,
    Bar,
    CartesianGrid,
    ComposedChart,
    ResponsiveContainer,
    Tooltip,
    XAxis,
    YAxis,
} from 'recharts';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { formatCompactNumber, formatCurrency } from '@/lib/format-utils';
import type { PeriodType, TrendDataPoint } from '@/types/chart';

interface Props {
    data: TrendDataPoint[];
    period: PeriodType;
    onPeriodChange: (p: PeriodType) => void;
    loading?: boolean;
}

const PERIODS: { value: PeriodType; label: string }[] = [
    { value: 'daily', label: 'Today' },
    { value: 'weekly', label: 'This Week' },
    { value: 'monthly', label: 'This Month' },
    { value: 'yearly', label: 'This Year' },
];

export function RevenueTrendChart({
    data,
    period,
    onPeriodChange,
    loading,
}: Props) {
    return (
        <Card className="surface-ring col-span-full border border-border bg-card lg:col-span-8">
            <CardHeader className="flex flex-col items-start justify-between gap-3 sm:flex-row sm:items-center">
                <CardTitle className="text-lg font-semibold">
                    Revenue &amp; Orders Trend
                </CardTitle>
                <div className="flex flex-wrap gap-1 rounded-lg bg-muted p-1">
                    {PERIODS.map((p) => (
                        <button
                            key={p.value}
                            type="button"
                            onClick={() => onPeriodChange(p.value)}
                            className={`min-h-9 rounded-md px-3 py-1.5 text-xs font-medium transition-colors focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none ${
                                period === p.value
                                    ? 'bg-primary text-primary-foreground shadow-sm'
                                    : 'text-muted-foreground hover:text-foreground'
                            }`}
                        >
                            {p.label}
                        </button>
                    ))}
                </div>
            </CardHeader>
            <CardContent>
                {loading ? (
                    <div
                        role="status"
                        className="flex h-[350px] items-center justify-center"
                    >
                        <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent" />
                        <span className="sr-only">
                            Loading revenue trend chart…
                        </span>
                    </div>
                ) : (
                    <ResponsiveContainer width="100%" height={350}>
                        <ComposedChart
                            data={data}
                            margin={{ top: 5, right: 10, left: 0, bottom: 5 }}
                        >
                            <defs>
                                <linearGradient
                                    id="gradientRevenue"
                                    x1="0"
                                    y1="0"
                                    x2="0"
                                    y2="1"
                                >
                                    <stop
                                        offset="0%"
                                        stopColor="#047857"
                                        stopOpacity={0.25}
                                    />
                                    <stop
                                        offset="100%"
                                        stopColor="#047857"
                                        stopOpacity={0.02}
                                    />
                                </linearGradient>
                            </defs>
                            <CartesianGrid
                                strokeDasharray="3 3"
                                className="stroke-muted"
                            />
                            <XAxis
                                dataKey="label"
                                tick={{ fontSize: 12 }}
                                className="fill-muted-foreground"
                            />
                            <YAxis
                                yAxisId="revenue"
                                tickFormatter={formatCompactNumber}
                                tick={{ fontSize: 11 }}
                                className="fill-muted-foreground"
                            />
                            <YAxis
                                yAxisId="orders"
                                orientation="right"
                                tick={{ fontSize: 11 }}
                                className="fill-muted-foreground"
                            />
                            <Tooltip
                                contentStyle={{
                                    backgroundColor: 'hsl(var(--card))',
                                    border: '1px solid hsl(var(--border))',
                                    borderRadius: '8px',
                                    fontSize: '13px',
                                }}
                                formatter={
                                    ((value: any, name: any) => [
                                        name === 'revenue'
                                            ? formatCurrency(value as number)
                                            : value,
                                        name === 'revenue'
                                            ? 'Revenue'
                                            : 'Orders',
                                    ]) as any
                                }
                            />
                            <Area
                                yAxisId="revenue"
                                type="monotone"
                                dataKey="revenue"
                                stroke="#047857"
                                fill="url(#gradientRevenue)"
                                strokeWidth={2}
                            />
                            <Bar
                                yAxisId="orders"
                                dataKey="orders"
                                fill="#4338ca"
                                opacity={0.6}
                                radius={[4, 4, 0, 0]}
                                barSize={20}
                            />
                        </ComposedChart>
                    </ResponsiveContainer>
                )}
            </CardContent>
        </Card>
    );
}
