import { router } from '@inertiajs/react';
import type { ColumnDef } from '@tanstack/react-table';
import { Check, CheckCircle2, Eye, Send, XCircle } from 'lucide-react';
import { DeleteConfirmDialog } from '@/components/delete-confirm-dialog';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
    Tooltip,
    TooltipContent,
    TooltipTrigger,
} from '@/components/ui/tooltip';
import { formatDateTime, formatRelativeTime } from '@/lib/date-utils';
import { formatCurrency } from '@/lib/format-utils';
import { getOrderStatusBadgeClass } from '@/lib/status-styles';
import type { Order } from '@/types';

export const columns = (roles: string[]): ColumnDef<Order>[] => [
    {
        id: 'No',
        header: 'No',
        cell: ({ row }) => (
            <span className="tabular-nums">{row.index + 1}</span>
        ),
        meta: {
            className: 'w-10 text-center',
        },
    },
    {
        accessorKey: 'order_code',
        header: 'Order Code',
        cell: ({ row }) => (
            <span className="font-mono text-xs font-medium">
                {row.original.order_code}
            </span>
        ),
    },
    {
        accessorKey: 'customer_name',
        header: 'Customer',
        cell: ({ row }) => (
            <span className="font-medium text-foreground capitalize">
                {row.original.customer_name || 'Walk-in'}
            </span>
        ),
    },
    {
        accessorKey: 'grand_total',
        header: 'Total',
        cell: ({ row }) => (
            <span className="font-bold text-primary tabular-nums">
                {formatCurrency(Number(row.original.grand_total))}
            </span>
        ),
    },
    {
        accessorKey: 'status',
        header: 'Status',
        cell: ({ row }) => {
            const status = row.original.status;

            return (
                <Badge
                    className={`capitalize ${getOrderStatusBadgeClass(status)}`}
                >
                    {status}
                </Badge>
            );
        },
    },
    {
        accessorKey: 'table_number',
        header: 'Table',
        cell: ({ row }) => (
            <span className="tabular-nums">{row.original.table_number}</span>
        ),
        meta: {
            className: 'w-14 text-center',
        },
    },
    {
        accessorKey: 'payment_method',
        header: 'Payment',
        meta: {
            className: 'capitalize',
        },
    },
    {
        accessorKey: 'note',
        header: 'Note',
        cell: ({ row }) => row.original.note || '-',
    },
    {
        accessorKey: 'created_at',
        header: 'Created At',
        cell: ({ row }) => {
            const date = row.original.created_at;

            return (
                <div className="flex flex-col">
                    <span className="font-medium text-foreground">
                        {formatRelativeTime(date)}
                    </span>
                    <span className="text-[11px] text-muted-foreground tabular-nums">
                        {formatDateTime(date)}
                    </span>
                </div>
            );
        },
    },
    {
        id: 'actions',
        header: 'Actions',
        meta: {
            className: 'w-44 text-center',
        },
        cell: ({ row }) => {
            const order = row.original;

            const isManager =
                roles.includes('super_admin') || roles.includes('admin');
            const isCashier = roles.includes('cashier');
            const isChef = roles.includes('chef');

            const canConfirmPayment =
                (isManager || isCashier) && order.status === 'pending';
            const canCancel =
                (isManager || isCashier) && order.status === 'pending';
            const canMarkCooked =
                (isManager || isChef) && order.status === 'settlement';
            const canServe =
                (isManager || isCashier) && order.status === 'cooked';

            const handleUpdateStatus = () => {
                router.post(`/orders/${order.id}/status`);
            };

            return (
                <div className="flex items-center justify-center gap-1">
                    <Tooltip>
                        <TooltipTrigger asChild>
                            <Button
                                type="button"
                                variant="ghost"
                                size="icon"
                                aria-label={`View order ${order.order_code}`}
                                className="h-10 w-10 text-muted-foreground hover:bg-muted hover:text-primary sm:h-8 sm:w-8"
                                onClick={() => router.get(`/orders/${order.id}`)}
                            >
                                <Eye className="h-4 w-4" aria-hidden="true" />
                            </Button>
                        </TooltipTrigger>
                        <TooltipContent>Order Details</TooltipContent>
                    </Tooltip>

                    {canConfirmPayment && (
                        <Tooltip>
                            <TooltipTrigger asChild>
                                <Button
                                    type="button"
                                    variant="ghost"
                                    size="icon"
                                    aria-label={`Confirm payment for ${order.order_code}`}
                                    className="h-10 w-10 text-emerald-700 hover:bg-muted dark:text-emerald-300 sm:h-8 sm:w-8"
                                    onClick={handleUpdateStatus}
                                >
                                    <CheckCircle2
                                        className="h-4 w-4"
                                        aria-hidden="true"
                                    />
                                </Button>
                            </TooltipTrigger>
                            <TooltipContent>Confirm Payment</TooltipContent>
                        </Tooltip>
                    )}

                    {canCancel && (
                        <DeleteConfirmDialog
                            title="Cancel Order?"
                            description={
                                <>
                                    Are you sure you want to cancel order{' '}
                                    <b>{order.order_code}</b>? Stock will be
                                    restored.
                                </>
                            }
                            confirmLabel="Cancel Order"
                            cancelLabel="Keep Order"
                            onConfirm={() =>
                                router.post(`/orders/${order.id}/cancel`)
                            }
                            trigger={
                                <Button
                                    type="button"
                                    variant="ghost"
                                    size="icon"
                                    aria-label={`Cancel order ${order.order_code}`}
                                    className="h-10 w-10 text-destructive hover:bg-muted hover:text-destructive sm:h-8 sm:w-8"
                                >
                                    <XCircle
                                        className="h-4 w-4"
                                        aria-hidden="true"
                                    />
                                </Button>
                            }
                        />
                    )}

                    {canMarkCooked && (
                        <Tooltip>
                            <TooltipTrigger asChild>
                                <Button
                                    type="button"
                                    variant="ghost"
                                    size="icon"
                                    aria-label={`Mark order ${order.order_code} as cooked`}
                                    className="h-10 w-10 text-emerald-700 hover:bg-muted dark:text-emerald-300 sm:h-8 sm:w-8"
                                    onClick={handleUpdateStatus}
                                >
                                    <Check
                                        className="h-4 w-4"
                                        aria-hidden="true"
                                    />
                                </Button>
                            </TooltipTrigger>
                            <TooltipContent>Mark as Cooked</TooltipContent>
                        </Tooltip>
                    )}

                    {canServe && (
                        <Tooltip>
                            <TooltipTrigger asChild>
                                <Button
                                    type="button"
                                    variant="ghost"
                                    size="icon"
                                    aria-label={`Serve order ${order.order_code}`}
                                    className="h-10 w-10 text-indigo-700 hover:bg-muted dark:text-indigo-300 sm:h-8 sm:w-8"
                                    onClick={handleUpdateStatus}
                                >
                                    <Send
                                        className="h-4 w-4"
                                        aria-hidden="true"
                                    />
                                </Button>
                            </TooltipTrigger>
                            <TooltipContent>Serve Order</TooltipContent>
                        </Tooltip>
                    )}
                </div>
            );
        },
    },
];
