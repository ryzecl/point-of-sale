import { Head, Link } from '@inertiajs/react';
import {
    AlertTriangle,
    ArrowLeft,
    Calendar,
    CreditCard,
    Hash,
    Loader2,
    Printer,
    User,
    UserCircle,
    Utensils,
} from 'lucide-react';
import { useRef } from 'react';
import { useReactToPrint } from 'react-to-print';
import Receipt from '@/components/receipt/Receipt';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
    Card,
    CardContent,
    CardDescription,
    CardFooter,
    CardHeader,
    CardTitle,
} from '@/components/ui/card';
import { Separator } from '@/components/ui/separator';
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from '@/components/ui/table';
import { useReceiptData } from '@/hooks/use-receipt-data';
import { formatDateTime } from '@/lib/date-utils';
import { formatCurrency } from '@/lib/format-utils';
import { getOrderStatusBadgeClass } from '@/lib/status-styles';
import { cn } from '@/lib/utils';
import type { Order } from '@/types';

interface ShowProps {
    order: { data: Order };
}

export default function Show({ order: { data: order } }: ShowProps) {
    const receiptRef = useRef<HTMLDivElement>(null);
    const { receiptData, loading, error, fetchReceipt } = useReceiptData();

    const handlePrint = useReactToPrint({
        contentRef: receiptRef,
        documentTitle: `Receipt-${order.order_code}`,
    });

    const handleReprint = async () => {
        const data = await fetchReceipt(order.id);

        if (data) {
            setTimeout(() => {
                handlePrint();
            }, 100);
        }
    };

    return (
        <>
            <Head title={`Order Detail - ${order.order_code}`} />
            <div className="container mx-auto space-y-6 p-5 pb-10">
                {error && (
                    <Alert variant="destructive">
                        <AlertTriangle className="size-4" aria-hidden="true" />
                        <AlertTitle>Receipt Unavailable</AlertTitle>
                        <AlertDescription className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                            <span>
                                Failed to load receipt data ({error}). Try
                                again.
                            </span>
                            <Button
                                type="button"
                                variant="outline"
                                size="sm"
                                className="w-fit"
                                onClick={handleReprint}
                            >
                                Retry
                            </Button>
                        </AlertDescription>
                    </Alert>
                )}

                <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
                    <div>
                        <Link
                            href="/orders"
                            className="inline-flex min-h-10 items-center gap-2 text-sm text-muted-foreground transition-colors hover:text-primary"
                        >
                            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                            Back to Orders
                        </Link>
                        <h1 className="mt-1 font-mono text-2xl font-bold tracking-tight sm:text-3xl">
                            Order {order.order_code}
                        </h1>
                        <div className="mt-1 flex items-center gap-2 font-medium text-muted-foreground">
                            <UserCircle
                                className="h-4 w-4 text-primary"
                                aria-hidden="true"
                            />
                            Customer:{' '}
                            <span className="text-foreground">
                                {order.customer_name}
                            </span>
                        </div>
                    </div>
                    <div className="flex items-center gap-2">
                        <div style={{ display: 'none' }}>
                            {receiptData && (
                                <Receipt ref={receiptRef} data={receiptData} />
                            )}
                        </div>

                        <Button
                            type="button"
                            variant="outline"
                            onClick={handleReprint}
                            disabled={loading}
                            className="inline-flex min-h-10"
                        >
                            {loading ? (
                                <Loader2
                                    className="mr-2 h-4 w-4 animate-spin"
                                    aria-hidden="true"
                                />
                            ) : (
                                <Printer
                                    className="mr-2 h-4 w-4"
                                    aria-hidden="true"
                                />
                            )}
                            Print Receipt
                        </Button>
                    </div>
                </div>

                <div className="grid gap-6 lg:grid-cols-3">
                    <div className="space-y-6 lg:col-span-2">
                        <Card className="overflow-hidden border border-border bg-card surface-ring">
                            <CardHeader className="bg-muted/40">
                                <div className="flex items-center justify-between gap-2">
                                    <div className="space-y-1">
                                        <CardTitle className="text-xl">
                                            Items Summary
                                        </CardTitle>
                                        <CardDescription>
                                            Detailed list of items in this order
                                        </CardDescription>
                                    </div>
                                    <Badge
                                        className={cn(
                                            'px-3 py-1 text-xs font-bold uppercase',
                                            getOrderStatusBadgeClass(
                                                order.status,
                                            ),
                                        )}
                                    >
                                        {order.status}
                                    </Badge>
                                </div>
                            </CardHeader>
                            <CardContent className="p-0">
                                <Table>
                                    <TableHeader>
                                        <TableRow className="hover:bg-transparent">
                                            <TableHead className="pl-6">
                                                Item
                                            </TableHead>
                                            <TableHead className="text-center">
                                                Qty
                                            </TableHead>
                                            <TableHead className="text-right">
                                                Price
                                            </TableHead>
                                            <TableHead className="pr-6 text-right">
                                                Total
                                            </TableHead>
                                        </TableRow>
                                    </TableHeader>
                                    <TableBody>
                                        {order.order_items?.map((item) => (
                                            <TableRow key={item.id}>
                                                <TableCell className="py-4 pl-6">
                                                    <div className="flex items-center gap-3">
                                                        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-muted text-foreground">
                                                            <Utensils
                                                                className="h-5 w-5"
                                                                aria-hidden="true"
                                                            />
                                                        </div>
                                                        <div>
                                                            <div className="font-semibold text-foreground capitalize">
                                                                {item.item
                                                                    ?.name ||
                                                                    'Unknown Item'}
                                                            </div>
                                                            <div className="line-clamp-1 max-w-[200px] text-xs text-muted-foreground">
                                                                {item.item
                                                                    ?.description ||
                                                                    'No description'}
                                                            </div>
                                                        </div>
                                                    </div>
                                                </TableCell>
                                                <TableCell className="text-center font-medium tabular-nums">
                                                    {item.quantity}
                                                </TableCell>
                                                <TableCell className="text-right text-muted-foreground tabular-nums">
                                                    {formatCurrency(item.price)}
                                                </TableCell>
                                                <TableCell className="pr-6 text-right font-bold text-foreground tabular-nums">
                                                    {formatCurrency(
                                                        item.total_price,
                                                    )}
                                                </TableCell>
                                            </TableRow>
                                        ))}
                                    </TableBody>
                                </Table>
                            </CardContent>
                        </Card>

                        {order.note && (
                            <Card className="border border-border bg-muted/30">
                                <CardHeader className="pb-2">
                                    <CardTitle className="text-sm font-semibold text-foreground">
                                        Note
                                    </CardTitle>
                                </CardHeader>
                                <CardContent>
                                    <p className="text-sm text-muted-foreground italic">
                                        &ldquo;{order.note}&rdquo;
                                    </p>
                                </CardContent>
                            </Card>
                        )}
                    </div>

                    <div className="space-y-6">
                        <Card className="overflow-hidden border border-border bg-card surface-ring">
                            <CardHeader className="bg-muted/40">
                                <CardTitle className="text-lg">
                                    Information
                                </CardTitle>
                            </CardHeader>
                            <CardContent className="space-y-4 pt-6">
                                <div className="flex items-center justify-between gap-2">
                                    <div className="flex items-center gap-2 text-sm text-muted-foreground">
                                        <User
                                            className="h-4 w-4"
                                            aria-hidden="true"
                                        />
                                        Customer
                                    </div>
                                    <div className="text-sm font-bold text-foreground">
                                        {order.customer_name}
                                    </div>
                                </div>
                                <Separator />
                                <div className="flex items-center justify-between gap-2">
                                    <div className="flex items-center gap-2 text-sm text-muted-foreground">
                                        <Hash
                                            className="h-4 w-4"
                                            aria-hidden="true"
                                        />
                                        Order Code
                                    </div>
                                    <div className="font-mono text-sm font-bold tracking-wider text-primary">
                                        {order.order_code}
                                    </div>
                                </div>
                                <Separator />
                                <div className="flex items-center justify-between gap-2">
                                    <div className="flex items-center gap-2 text-sm text-muted-foreground">
                                        <Calendar
                                            className="h-4 w-4"
                                            aria-hidden="true"
                                        />
                                        Date
                                    </div>
                                    <div className="text-sm font-medium tabular-nums">
                                        {formatDateTime(order.created_at)}
                                    </div>
                                </div>
                                <Separator />
                                <div className="flex items-center justify-between gap-2">
                                    <div className="flex items-center gap-2 text-sm text-muted-foreground">
                                        <User
                                            className="h-4 w-4"
                                            aria-hidden="true"
                                        />
                                        Cashier
                                    </div>
                                    <div className="text-sm font-medium">
                                        {order.user?.name || 'System'}
                                    </div>
                                </div>
                                <Separator />
                                <div className="flex items-center justify-between gap-2">
                                    <div className="flex items-center gap-2 text-sm text-muted-foreground">
                                        <Utensils
                                            className="h-4 w-4"
                                            aria-hidden="true"
                                        />
                                        Table Number
                                    </div>
                                    <div className="rounded bg-muted px-2 py-0.5 text-sm font-bold text-foreground tabular-nums">
                                        Table {order.table_number}
                                    </div>
                                </div>
                            </CardContent>
                        </Card>

                        <Card className="border border-slate-800 bg-slate-900 text-slate-50">
                            <CardHeader>
                                <CardTitle className="flex items-center justify-between text-lg">
                                    Payment
                                    <CreditCard
                                        className="h-5 w-5 text-slate-300"
                                        aria-hidden="true"
                                    />
                                </CardTitle>
                            </CardHeader>
                            <CardContent className="space-y-4">
                                <div className="flex items-center justify-between text-sm text-slate-200">
                                    <span>Subtotal</span>
                                    <span className="tabular-nums">
                                        {formatCurrency(order.subtotal)}
                                    </span>
                                </div>
                                {order.discount > 0 && (
                                    <div className="flex items-center justify-between text-sm text-emerald-300">
                                        <span>
                                            Discount
                                            {order.coupon_code
                                                ? ` (${order.coupon_code})`
                                                : ''}
                                        </span>
                                        <span className="tabular-nums">
                                            -{formatCurrency(order.discount)}
                                        </span>
                                    </div>
                                )}
                                <div className="flex items-center justify-between text-sm text-slate-200">
                                    <span>
                                        Tax (
                                        {Number(
                                            (
                                                (order.tax_rate ?? 0.1) * 100
                                            ).toFixed(2),
                                        )}
                                        %)
                                    </span>
                                    <span className="tabular-nums">
                                        {formatCurrency(order.tax)}
                                    </span>
                                </div>
                                <Separator className="bg-slate-700" />
                                <div className="flex items-center justify-between text-xl font-bold">
                                    <span>Total</span>
                                    <span className="text-emerald-300 tabular-nums">
                                        {formatCurrency(order.grand_total)}
                                    </span>
                                </div>

                                <div className="mt-6 space-y-3 border-t border-slate-700 pt-4">
                                    <div className="flex items-center justify-between text-sm">
                                        <span className="font-medium text-slate-300 uppercase">
                                            {order.payment_provider &&
                                            order.payment_provider !== 'cash'
                                                ? order.payment_provider.replace(
                                                      '_',
                                                      ' ',
                                                  )
                                                : order.payment_method}
                                        </span>
                                        <span className="font-semibold tabular-nums">
                                            {formatCurrency(
                                                order.payment_amount,
                                            )}
                                        </span>
                                    </div>
                                    <div className="flex items-center justify-between text-sm">
                                        <span className="font-medium text-slate-300">
                                            Change
                                        </span>
                                        <span className="font-semibold tabular-nums">
                                            {formatCurrency(
                                                order.change_amount,
                                            )}
                                        </span>
                                    </div>
                                </div>
                            </CardContent>
                            <CardFooter className="flex justify-center border-t border-slate-800 bg-slate-950/50 py-4">
                                <div className="text-[11px] font-semibold tracking-wider text-slate-300 uppercase">
                                    Official Digital Receipt
                                </div>
                            </CardFooter>
                        </Card>
                    </div>
                </div>
            </div>
        </>
    );
}

Show.layout = {
    breadcrumbs: [
        { title: 'Order Management', href: '/orders' },
        { title: 'Detail', href: '' },
    ],
};
