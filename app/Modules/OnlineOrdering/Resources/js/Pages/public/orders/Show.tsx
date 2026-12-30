import { Head, Link, usePage, usePoll } from '@inertiajs/react';
import { ArrowLeft } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { formatDateTime } from '@/lib/date-utils';
import { formatCurrency } from '@/lib/format-utils';
import type { PublicAppSettings } from '@/types';
import OrderTotals from '../../../Components/OrderTotals';
import StorefrontLayout from '../../../Layouts/StorefrontLayout';
import OrderProgress from './components/OrderProgress';
import OrderStatusBadge from './components/OrderStatusBadge';
import PendingPayment from './components/PendingPayment';
import type { GuestOrderDetails, PaymentProps } from './types';

interface Props extends PaymentProps {
    order: GuestOrderDetails;
    success: boolean;
    menuUrl: string;
}

function LiveStatus() {
    usePoll(12000, {
        only: [
            'order',
            'paymentCheckout',
            'paymentConfig',
            'menuUrl',
            'appSettings',
        ],
    });

    return (
        <p className="text-center text-xs text-muted-foreground">
            Status updates automatically.
        </p>
    );
}

export default function OrderDetails({
    order,
    success,
    menuUrl,
    paymentConfig,
    paymentCheckout,
}: Props) {
    const { appSettings } = usePage<{ appSettings: PublicAppSettings }>().props;
    const kitchen = appSettings.modules?.kitchen_workflow ?? true;
    const ongoing = ['pending', 'settlement', 'cooked'].includes(order.status);
    const title = success && ongoing ? 'Order received' : 'Order details';

    return (
        <StorefrontLayout menuUrl={menuUrl} subtitle="Order tracking">
            <Head title={title + ' · ' + order.orderCode} />
            <main className="mx-auto w-full max-w-2xl px-4 py-6 sm:px-6 sm:py-10">
                <Link
                    href="/my-orders"
                    className="inline-flex min-h-11 items-center gap-2 text-sm font-medium hover:underline"
                >
                    <ArrowLeft className="size-4" aria-hidden="true" />
                    My orders
                </Link>
                <div className="mt-2 mb-6 flex flex-wrap items-center justify-between gap-3">
                    <h1 className="text-3xl font-semibold tracking-tight">
                        {title}
                    </h1>
                    <div role="status">
                        <OrderStatusBadge status={order.status} />
                    </div>
                </div>
                <div className="space-y-6 rounded-xl border border-border bg-card p-4 sm:p-7">
                    <div className="flex flex-wrap items-baseline justify-between gap-2">
                        <p className="font-mono font-semibold wrap-anywhere">
                            #{order.orderCode}
                        </p>
                        <p className="text-sm text-muted-foreground">
                            {formatDateTime(order.createdAt)}
                        </p>
                    </div>
                    <OrderProgress status={order.status} kitchen={kitchen} />
                    {ongoing && <LiveStatus />}
                    {order.status === 'pending' &&
                        (order.paymentMethod === 'cash' ? (
                            <p className="rounded-lg bg-muted p-4 text-sm text-zinc-600 dark:text-zinc-300">
                                Give your order code to the cashier and pay{' '}
                                {formatCurrency(order.grandTotal)} at the
                                counter.
                            </p>
                        ) : (
                            <PendingPayment
                                paymentConfig={paymentConfig}
                                paymentCheckout={paymentCheckout}
                            />
                        ))}
                    <section className="space-y-4 border-t border-border pt-5">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                            <h2 className="font-semibold">
                                {order.tableNumber
                                    ? 'Table ' + order.tableNumber
                                    : 'Takeaway'}
                            </h2>
                            <p className="text-sm text-muted-foreground">
                                {order.paymentMethod === 'cash'
                                    ? 'Cash'
                                    : 'Online payment'}
                            </p>
                        </div>
                        <ul className="space-y-3 text-sm">
                            {order.items.map((item, index) => (
                                <li
                                    key={index}
                                    className="flex justify-between gap-3"
                                >
                                    <div className="min-w-0">
                                        <p className="font-medium wrap-anywhere">
                                            {item.name}
                                        </p>
                                        <p className="text-xs text-muted-foreground">
                                            {item.quantity} ×{' '}
                                            {formatCurrency(item.price)}
                                        </p>
                                    </div>
                                    <span className="font-mono tabular-nums">
                                        {formatCurrency(
                                            item.quantity * item.price,
                                        )}
                                    </span>
                                </li>
                            ))}
                        </ul>
                        <OrderTotals
                            subtotal={order.subtotal}
                            discount={order.discount}
                            couponCode={order.couponCode}
                            tax={order.tax}
                            grandTotal={order.grandTotal}
                        />
                    </section>
                </div>
                <div className="mt-6 flex flex-wrap gap-3">
                    {success && (
                        <Button asChild className="min-h-11 flex-1">
                            <Link href={'/my-orders/' + order.id}>
                                Track order
                            </Link>
                        </Button>
                    )}
                    <Button
                        variant="outline"
                        asChild
                        className="min-h-11 flex-1"
                    >
                        <Link href={menuUrl}>Back to menu</Link>
                    </Button>
                </div>
            </main>
        </StorefrontLayout>
    );
}
