import { Link, usePage } from '@inertiajs/react';
import { Button } from '@/components/ui/button';
import {
    Card,
    CardContent,
    CardDescription,
    CardHeader,
    CardTitle,
} from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { formatCurrency, formatNumber } from '@/lib/format-utils';
import type { PublicAppSettings } from '@/types';
import type { TopItem } from '@/types/chart';

interface Props {
    items: TopItem[];
    loading?: boolean;
}

export function TopItemsList({ items, loading }: Props) {
    const { appSettings } = usePage<{ appSettings?: PublicAppSettings }>()
        .props;
    const reportsEnabled = appSettings?.modules?.sales_reports ?? true;

    const maxRevenue = items.reduce(
        (max, item) => Math.max(max, item.total_revenue),
        0,
    );

    return (
        <Card className="surface-ring col-span-full border border-border bg-card lg:col-span-6">
            <CardHeader className="flex flex-row items-start justify-between gap-2">
                <div className="space-y-1">
                    <CardTitle className="text-lg font-semibold">
                        Top Selling Items
                    </CardTitle>
                    <CardDescription>
                        Ranked by quantity sold in the selected period
                    </CardDescription>
                </div>
                {reportsEnabled && (
                    <Button
                        asChild
                        variant="ghost"
                        size="sm"
                        className="shrink-0 text-xs"
                    >
                        <Link href="/reports/sales">Full Report</Link>
                    </Button>
                )}
            </CardHeader>
            <CardContent>
                {loading ? (
                    <div role="status" className="space-y-4">
                        <span className="sr-only">
                            Loading top selling items…
                        </span>
                        {[1, 2, 3, 4].map((i) => (
                            <div key={i} className="flex items-center gap-3">
                                <Skeleton className="h-11 w-11 shrink-0 rounded-lg" />
                                <div className="flex-1 space-y-2">
                                    <div className="flex justify-between gap-4">
                                        <Skeleton className="h-4 w-36" />
                                        <Skeleton className="h-4 w-20" />
                                    </div>
                                    <Skeleton className="h-2 w-full rounded-full" />
                                </div>
                            </div>
                        ))}
                    </div>
                ) : items.length === 0 ? (
                    <div className="flex h-[200px] flex-col items-center justify-center rounded-lg border border-dashed border-border p-4 text-center">
                        <p className="text-sm font-medium text-foreground">
                            No sales recorded in this period
                        </p>
                        <p className="mt-1 text-xs text-muted-foreground">
                            Process orders in Cashier to rank top-selling menu
                            items.
                        </p>
                    </div>
                ) : (
                    <div className="space-y-4">
                        {items.map((item, index) => {
                            const widthPct =
                                maxRevenue > 0
                                    ? Math.max(
                                          4,
                                          Math.round(
                                              (item.total_revenue /
                                                  maxRevenue) *
                                                  100,
                                          ),
                                      )
                                    : 0;

                            return (
                                <div
                                    key={`${item.name}-${index}`}
                                    className="flex items-center gap-3"
                                >
                                    <div className="relative flex h-11 w-11 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-border bg-muted">
                                        {item.img ? (
                                            <img
                                                src={item.img}
                                                alt={item.name}
                                                className="h-full w-full object-cover"
                                            />
                                        ) : (
                                            <span className="font-mono text-xs font-semibold text-zinc-600 dark:text-zinc-300">
                                                #{index + 1}
                                            </span>
                                        )}
                                        {item.img && (
                                            <span className="absolute top-0 left-0 rounded-br-md bg-primary px-1.5 py-0.5 font-mono text-[10px] font-bold text-primary-foreground tabular-nums">
                                                {index + 1}
                                            </span>
                                        )}
                                    </div>

                                    <div className="min-w-0 flex-1 space-y-1.5">
                                        <div className="flex items-baseline justify-between gap-3">
                                            <h4 className="truncate text-sm font-semibold text-foreground capitalize">
                                                {item.name}
                                            </h4>
                                            <span className="shrink-0 font-mono text-sm font-semibold text-foreground tabular-nums">
                                                {formatCurrency(
                                                    item.total_revenue,
                                                )}
                                            </span>
                                        </div>

                                        <div className="flex items-center gap-3">
                                            <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-muted">
                                                <div
                                                    className="h-full rounded-full bg-primary transition-transform motion-reduce:transition-none"
                                                    style={{
                                                        width: `${widthPct}%`,
                                                    }}
                                                />
                                            </div>
                                            <span className="shrink-0 font-mono text-xs text-muted-foreground tabular-nums">
                                                {formatNumber(item.total_qty)}{' '}
                                                sold
                                            </span>
                                        </div>
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                )}
            </CardContent>
        </Card>
    );
}
