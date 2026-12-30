import { History } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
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
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-4">
                <CardTitle className="flex items-center gap-2 text-lg font-semibold">
                    <History
                        className="size-5 text-muted-foreground"
                        aria-hidden="true"
                    />
                    Recent Order Activities
                </CardTitle>
            </CardHeader>
            <CardContent>
                {loading ? (
                    <div role="status" className="space-y-4">
                        <span className="sr-only">Loading recent orders…</span>
                        {[1, 2, 3, 4, 5].map((i) => (
                            <div
                                key={i}
                                className="flex animate-pulse items-center justify-between"
                            >
                                <div className="space-y-2">
                                    <div className="h-4 w-32 rounded bg-muted" />
                                    <div className="h-3 w-20 rounded bg-muted" />
                                </div>
                                <div className="h-6 w-16 rounded bg-muted" />
                            </div>
                        ))}
                    </div>
                ) : orders.length === 0 ? (
                    <div className="flex flex-col items-center justify-center py-8 text-center">
                        <p className="text-sm font-medium text-foreground">
                            No recent order activity
                        </p>
                        <p className="mt-1 text-xs text-muted-foreground">
                            New orders created in Cashier will appear here.
                        </p>
                    </div>
                ) : (
                    <div className="space-y-5">
                        {orders.map((order) => (
                            <div
                                key={order.id}
                                className="group flex items-center justify-between gap-3"
                            >
                                <div className="min-w-0 space-y-1">
                                    <p className="truncate text-sm leading-none font-medium text-foreground">
                                        {order.customer_name ||
                                            `Order #${order.id}`}
                                    </p>
                                    <p className="text-xs text-muted-foreground tabular-nums">
                                        {order.created_at} •{' '}
                                        {formatCurrency(order.grand_total)}
                                    </p>
                                </div>
                                <Badge
                                    className={`shrink-0 text-[10px] font-semibold tracking-wider uppercase ${getOrderStatusBadgeClass(order.status)}`}
                                >
                                    {order.status}
                                </Badge>
                            </div>
                        ))}
                    </div>
                )}
            </CardContent>
        </Card>
    );
}
