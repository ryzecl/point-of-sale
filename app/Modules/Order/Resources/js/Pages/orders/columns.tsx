import { Link, router, usePage } from '@inertiajs/react';
import type { ColumnDef } from '@tanstack/react-table';
import {
    Check,
    CheckCircle2,
    Eye,
    MoreHorizontal,
    Send,
    XCircle,
} from 'lucide-react';
import { useState } from 'react';
import { DeleteConfirmDialog } from '@/components/delete-confirm-dialog';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuSeparator,
    DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { formatDateTime, formatRelativeTime } from '@/lib/date-utils';
import { formatCurrency } from '@/lib/format-utils';
import { getOrderStatusBadgeClass } from '@/lib/status-styles';
import type { Order, PublicAppSettings } from '@/types';

function OrderRowActions({ order, roles }: { order: Order; roles: string[] }) {
    const [cancelOpen, setCancelOpen] = useState(false);
    const { appSettings } = usePage<{ appSettings?: PublicAppSettings }>()
        .props;
    const kitchenEnabled = appSettings?.modules?.kitchen_workflow ?? true;

    const isManager = roles.includes('super_admin') || roles.includes('admin');
    const isCashier = roles.includes('cashier');
    const isChef = roles.includes('chef');

    const canConfirmPayment =
        (isManager || isCashier) && order.status === 'pending';
    const canCancel = (isManager || isCashier) && order.status === 'pending';
    const canMarkCooked =
        kitchenEnabled && (isManager || isChef) && order.status === 'settlement';
    const canServe =
        (isManager || isCashier) &&
        (order.status === 'cooked' ||
            (!kitchenEnabled && order.status === 'settlement'));

    const handleUpdateStatus = () => {
        router.post(`/orders/${order.id}/status`);
    };

    const primaryAction = canConfirmPayment
        ? {
              label: 'Confirm Pay',
              icon: CheckCircle2,
              className:
                  'text-emerald-700 hover:text-emerald-800 dark:text-emerald-300 dark:hover:text-emerald-200',
          }
        : canMarkCooked
          ? {
                label: 'Mark Cooked',
                icon: Check,
                className:
                    'text-emerald-700 hover:text-emerald-800 dark:text-emerald-300 dark:hover:text-emerald-200',
            }
          : canServe
            ? {
                  label: 'Serve',
                  icon: Send,
                  className:
                      'text-indigo-700 hover:text-indigo-800 dark:text-indigo-300 dark:hover:text-indigo-200',
              }
            : null;

    return (
        <div className="flex items-center justify-end gap-1.5">
            {primaryAction && (
                <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={handleUpdateStatus}
                    className={`h-9 gap-1.5 px-2.5 text-xs sm:h-8 ${primaryAction.className}`}
                >
                    <primaryAction.icon
                        className="h-3.5 w-3.5"
                        aria-hidden="true"
                    />
                    <span>{primaryAction.label}</span>
                </Button>
            )}

            <DropdownMenu>
                <DropdownMenuTrigger asChild>
                    <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        aria-label={`Actions for order ${order.order_code}`}
                        className="h-10 w-10 text-muted-foreground hover:text-foreground sm:h-8 sm:w-8"
                    >
                        <MoreHorizontal
                            className="h-4 w-4"
                            aria-hidden="true"
                        />
                    </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-40">
                    <DropdownMenuItem
                        onSelect={() => router.get(`/orders/${order.id}`)}
                    >
                        <Eye aria-hidden="true" />
                        View details
                    </DropdownMenuItem>
                    {canCancel && (
                        <>
                            <DropdownMenuSeparator />
                            <DropdownMenuItem
                                onSelect={() => setCancelOpen(true)}
                                className="text-destructive focus:bg-destructive/10 focus:text-destructive dark:text-red-400 dark:focus:text-red-300"
                            >
                                <XCircle aria-hidden="true" />
                                Cancel order
                            </DropdownMenuItem>
                        </>
                    )}
                </DropdownMenuContent>
            </DropdownMenu>

            {canCancel && (
                <DeleteConfirmDialog
                    open={cancelOpen}
                    onOpenChange={setCancelOpen}
                    title="Cancel Order?"
                    description={
                        <>
                            Are you sure you want to cancel order{' '}
                            <b>{order.order_code}</b>? Stock will be restored.
                        </>
                    }
                    confirmLabel="Cancel Order"
                    cancelLabel="Keep Order"
                    onConfirm={() => router.post(`/orders/${order.id}/cancel`)}
                />
            )}
        </div>
    );
}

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
            <Link
                href={`/orders/${row.original.id}`}
                className="font-mono text-xs font-medium text-foreground underline-offset-4 hover:underline"
            >
                {row.original.order_code}
            </Link>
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
        header: () => <div className="text-right">Actions</div>,
        meta: {
            className: 'w-44 text-right',
        },
        cell: ({ row }) => <OrderRowActions order={row.original} roles={roles} />,
    },
];
