import { Link } from '@inertiajs/react';
import { format } from 'date-fns';
import { Badge } from '@/components/ui/badge';
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from '@/components/ui/table';
import { formatCurrency } from '@/lib/format-utils';

interface OrderItem {
    id: number;
    order_code: string;
    customer_name: string;
    created_at: string;
    payment_method: string;
    grand_total: number;
    discount: number;
    user?: {
        name: string;
    };
}

interface PaginationLink {
    url: string | null;
    label: string;
    active: boolean;
}

interface PaginatedData {
    data: OrderItem[];
    meta: {
        current_page: number;
        last_page: number;
        links: PaginationLink[];
    };
}

interface ReportDataTableProps {
    orders: PaginatedData;
}

function formatPaginationLabel(label: string): string {
    return label
        .replace(/&laquo;/g, '«')
        .replace(/&raquo;/g, '»')
        .trim();
}

export default function ReportDataTable({ orders }: ReportDataTableProps) {
    return (
        <div className="overflow-hidden rounded-xl border border-border bg-card">
            <Table>
                <TableHeader>
                    <TableRow className="bg-muted/50">
                        <TableHead className="w-[160px]">Order Code</TableHead>
                        <TableHead>Date</TableHead>
                        <TableHead>Customer</TableHead>
                        <TableHead>Cashier</TableHead>
                        <TableHead>Payment</TableHead>
                        <TableHead className="text-right">Discount</TableHead>
                        <TableHead className="text-right">Total</TableHead>
                    </TableRow>
                </TableHeader>
                <TableBody>
                    {orders.data.length === 0 ? (
                        <TableRow>
                            <TableCell
                                colSpan={7}
                                className="h-28 text-center text-muted-foreground"
                            >
                                No paid transactions found for this date range
                                or payment method. Try widening the date filter.
                            </TableCell>
                        </TableRow>
                    ) : (
                        orders.data.map((order) => (
                            <TableRow key={order.id}>
                                <TableCell className="font-mono text-xs font-medium">
                                    <Link
                                        href={`/orders/${order.id}`}
                                        className="text-primary underline-offset-4 hover:underline"
                                    >
                                        {order.order_code}
                                    </Link>
                                </TableCell>
                                <TableCell className="tabular-nums">
                                    {format(
                                        new Date(order.created_at),
                                        'dd MMM yyyy HH:mm',
                                    )}
                                </TableCell>
                                <TableCell>
                                    {order.customer_name || 'Walk-in'}
                                </TableCell>
                                <TableCell>{order.user?.name || '-'}</TableCell>
                                <TableCell>
                                    <Badge
                                        variant="outline"
                                        className="capitalize"
                                    >
                                        {order.payment_method}
                                    </Badge>
                                </TableCell>
                                <TableCell className="text-right text-red-700 tabular-nums dark:text-red-400">
                                    {order.discount > 0
                                        ? `-${formatCurrency(order.discount)}`
                                        : '-'}
                                </TableCell>
                                <TableCell className="text-right font-bold tabular-nums">
                                    {formatCurrency(order.grand_total)}
                                </TableCell>
                            </TableRow>
                        ))
                    )}
                </TableBody>
            </Table>

            <div className="flex flex-col gap-3 border-t border-border px-4 py-4 text-sm text-muted-foreground sm:flex-row sm:items-center sm:justify-between">
                <div className="tabular-nums">
                    Showing page {orders.meta.current_page} of{' '}
                    {orders.meta.last_page}
                </div>
                <div className="flex flex-wrap gap-2">
                    {orders.meta.links.map((link, idx) => (
                        <Link
                            key={idx}
                            href={link.url || '#'}
                            className={`inline-flex min-h-9 items-center rounded-md border px-3 py-1 transition-colors focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none ${
                                link.active
                                    ? 'border-primary bg-primary text-primary-foreground'
                                    : 'border-border bg-background hover:bg-muted'
                            } ${!link.url ? 'pointer-events-none opacity-50' : ''}`}
                        >
                            {formatPaginationLabel(link.label)}
                        </Link>
                    ))}
                </div>
            </div>
        </div>
    );
}
