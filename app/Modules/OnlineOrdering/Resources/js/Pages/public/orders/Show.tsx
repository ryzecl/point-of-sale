import { Head, Link, usePage, usePoll } from '@inertiajs/react';
import { ArrowLeft } from 'lucide-react';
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
        <p className="text-center text-xs text-[var(--sq-ink-muted)]">
            Status pesanan diperbarui secara otomatis.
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
    const title = success && ongoing ? 'Pesanan diterima' : 'Detail pesanan';

    return (
        <StorefrontLayout menuUrl={menuUrl} subtitle="Pelacakan pesanan">
            <Head title={title + ' | ' + order.orderCode} />
            <main className="mx-auto w-full max-w-[700px] px-4 py-8 sm:px-6 lg:py-12">
                <Link href="/my-orders" className="sq-btn-outline px-4 text-sm">
                    <ArrowLeft className="size-4" aria-hidden="true" />
                    <span>Pesanan Saya</span>
                </Link>

                <div className="mt-6 mb-7 flex flex-wrap items-end justify-between gap-4">
                    <div>
                        <p className="sq-eyebrow">Status Pesanan</p>
                        <h1 className="mt-3 font-editorial text-[clamp(2.25rem,4.5vw,3.25rem)] leading-[1.06] font-normal tracking-[-0.03em] text-[var(--sq-ink)]">
                            {title}
                        </h1>
                    </div>
                    <div role="status">
                        <OrderStatusBadge status={order.status} />
                    </div>
                </div>

                <div className="sq-card-composite space-y-6 p-5 sm:p-8">
                    <div className="flex flex-wrap items-baseline justify-between gap-2">
                        <p className="font-public-mono text-base font-medium wrap-anywhere text-[var(--sq-ink)]">
                            #{order.orderCode}
                        </p>
                        <p className="text-sm text-[var(--sq-ink-muted)]">
                            {formatDateTime(order.createdAt)}
                        </p>
                    </div>

                    <OrderProgress status={order.status} kitchen={kitchen} />

                    {ongoing && <LiveStatus />}

                    {order.status === 'pending' &&
                        (order.paymentMethod === 'cash' ? (
                            <p className="rounded-[20px] bg-[var(--sq-cream)] p-4 text-sm leading-6 text-[var(--sq-ink-medium)]">
                                Sebutkan kode pesanan kepada kasir dan bayar{' '}
                                <strong className="font-public-mono font-medium text-[var(--sq-ink)] tabular-nums">
                                    {formatCurrency(order.grandTotal)}
                                </strong>{' '}
                                di meja kasir.
                            </p>
                        ) : (
                            <PendingPayment
                                paymentConfig={paymentConfig}
                                paymentCheckout={paymentCheckout}
                            />
                        ))}

                    <section className="space-y-4 border-t border-[var(--sq-hairline)] pt-5">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                            <h2 className="text-base font-medium text-[var(--sq-ink)]">
                                {order.tableNumber
                                    ? 'Meja ' + order.tableNumber
                                    : 'Bawa pulang'}
                            </h2>
                            <p className="text-sm text-[var(--sq-ink-muted)]">
                                {order.paymentMethod === 'cash'
                                    ? 'Tunai di kasir'
                                    : 'Pembayaran online'}
                            </p>
                        </div>
                        <ul className="space-y-3 text-sm">
                            {order.items.map((item, index) => (
                                <li
                                    key={index}
                                    className="flex justify-between gap-3"
                                >
                                    <div className="min-w-0">
                                        <p className="font-medium wrap-anywhere text-[var(--sq-ink)]">
                                            {item.name}
                                        </p>
                                        <p className="font-public-mono text-xs text-[var(--sq-ink-muted)] tabular-nums">
                                            {item.quantity} x{' '}
                                            {formatCurrency(item.price)}
                                        </p>
                                    </div>
                                    <span className="shrink-0 font-public-mono text-[var(--sq-ink)] tabular-nums">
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
                        <Link
                            href={'/my-orders/' + order.id}
                            className="sq-btn-primary flex-1"
                        >
                            Lacak Pesanan
                        </Link>
                    )}
                    <Link href={menuUrl} className="sq-btn-secondary flex-1">
                        Kembali ke Menu
                    </Link>
                </div>
            </main>
        </StorefrontLayout>
    );
}
