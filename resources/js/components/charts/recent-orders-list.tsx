import { Link } from '@inertiajs/react';
import { ChevronRight } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
    Card,
    CardContent,
    CardDescription,
    CardHeader,
    CardTitle,
} from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { formatCurrency } from '@/lib/format-utils';
import { getOrderStatusBadgeClass } from '@/lib/status-styles';
import type { RecentOrder } from '@/types/chart';

interface Props {
    orders: RecentOrder[];
    loading?: boolean;
}

export function RecentOrdersList({ orders, loading }: Props) {
    return (
        <Card className="surface-ring col-span-full border border-border bg-card lg:col-span-6">
            <CardHeader className="flex flex-row items-start justify-between gap-2">
                <div className="space-y-1">
                    <CardTitle className="text-lg font-semibold">
                        Recent Order Activities
                    </CardTitle>
                    <CardDescription>
                        Latest transactions across all statuses
                    </CardDescription>
                </div>
                <Button
                    asChild
                    variant="ghost"
                    size="sm"
                    className="shrink-0 text-xs"
                >
                    <Link href="/orders">View all</Link>
                </Button>
            </CardHeader>
            <CardContent>
                {loading ? (
                    <div role="status" className="space-y-3">
                        <span className="sr-only">Loading recent orders…</span>
                        {[1, 2, 3, 4, 5].map((i) => (
                            <div
                                key={i}
                                className="flex items-center justify-between gap-3 py-1.5"
                            >
                                <div className="space-y-2">
                                    <Skeleton className="h-4 w-36" />
                                    <Skeleton className="h-3 w-28" />
                                </div>
                                <Skeleton className="h-6 w-20 rounded-md" />
                            </div>
                        ))}
                    </div>
                ) : orders.length === 0 ? (
                    <div className="flex h-[200px] flex-col items-center justify-center rounded-lg border border-dashed border-border p-4 text-center">
                        <p className="text-sm font-medium text-foreground">
                            No recent order activity
                        </p>
                        <p className="mt-1 text-xs text-muted-foreground">
                            New orders created in Cashier will appear here.
                        </p>
                    </div>
                ) : (
                    <div className="divide-y divide-border">
                        {orders.map((order) => (
                            <Link
                                key={order.id}
                                href={`/orders/${order.id}`}
                                className="group -mx-2 flex min-h-14 items-center justify-between gap-3 rounded-lg px-2 py-2.5 transition-colors hover:bg-muted/60 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none motion-reduce:transition-none"
                            >
                                <div className="min-w-0 space-y-1">
                                    <p className="truncate text-sm leading-none font-medium text-foreground">
                                        {order.customer_name ||
                                            `Order #${order.id}`}
                                    </p>
                                    <p className="font-mono text-xs text-muted-foreground tabular-nums">
                                        {order.created_at} /{' '}
                                        {formatCurrency(order.grand_total)}
                                    </p>
                                </div>
                                <div className="flex shrink-0 items-center gap-2">
                                    <Badge
                                        className={`font-mono text-[10px] font-semibold tracking-wider uppercase ${getOrderStatusBadgeClass(order.status)}`}
                                    >
                                        {order.status}
                                    </Badge>
                                    <ChevronRight
                                        className="size-4 text-muted-foreground transition-transform group-hover:translate-x-0.5 motion-reduce:transition-none"
                                        aria-hidden="true"
                                    />
                                </div>
                            </Link>
                        ))}
                    </div>
                )}
            </CardContent>
        </Card>
    );
}
