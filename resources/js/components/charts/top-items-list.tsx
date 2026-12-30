import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { formatCurrency } from '@/lib/format-utils';
import type { TopItem } from '@/types/chart';

interface Props {
    items: TopItem[];
    loading?: boolean;
}

export function TopItemsList({ items, loading }: Props) {
    return (
        <Card className="surface-ring col-span-full border border-border bg-card lg:col-span-6">
            <CardHeader>
                <CardTitle className="text-lg font-semibold">
                    Top Selling Items
                </CardTitle>
            </CardHeader>
            <CardContent>
                {loading ? (
                    <div role="status" className="space-y-4">
                        <span className="sr-only">
                            Loading top selling items…
                        </span>
                        {[1, 2, 3].map((i) => (
                            <div
                                key={i}
                                className="flex animate-pulse items-center gap-4"
                            >
                                <div className="h-12 w-12 rounded-lg bg-muted" />
                                <div className="flex-1 space-y-2">
                                    <div className="h-4 w-1/3 rounded bg-muted" />
                                    <div className="h-3 w-1/4 rounded bg-muted" />
                                </div>
                            </div>
                        ))}
                    </div>
                ) : items.length === 0 ? (
                    <div className="flex h-[200px] flex-col items-center justify-center text-center">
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
                        {items.map((item, index) => (
                            <div
                                key={index}
                                className="group flex items-center justify-between rounded-xl p-2 transition-colors hover:bg-muted/50"
                            >
                                <div className="flex min-w-0 items-center gap-4">
                                    <div className="relative flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-muted">
                                        {item.img ? (
                                            <img
                                                src={item.img}
                                                alt={item.name}
                                                className="h-full w-full object-cover"
                                            />
                                        ) : (
                                            <span className="text-xs font-bold text-muted-foreground">
                                                IMG
                                            </span>
                                        )}
                                        <div className="absolute top-0 left-0 rounded-br-lg bg-primary px-1.5 py-0.5 text-[10px] font-bold text-primary-foreground tabular-nums">
                                            #{index + 1}
                                        </div>
                                    </div>
                                    <div className="min-w-0">
                                        <h4 className="truncate text-sm font-semibold text-foreground capitalize">
                                            {item.name}
                                        </h4>
                                        <p className="text-xs text-muted-foreground tabular-nums">
                                            {item.total_qty} sold
                                        </p>
                                    </div>
                                </div>
                                <div className="shrink-0 text-right">
                                    <p className="text-sm font-bold text-foreground tabular-nums">
                                        {formatCurrency(item.total_revenue)}
                                    </p>
                                    <Badge
                                        variant="secondary"
                                        className="mt-1 text-[10px] font-medium"
                                    >
                                        Revenue
                                    </Badge>
                                </div>
                            </div>
                        ))}
                    </div>
                )}
            </CardContent>
        </Card>
    );
}
