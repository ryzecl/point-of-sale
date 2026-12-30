import { Head, Link } from '@inertiajs/react';
import { ChevronRight, ReceiptText } from 'lucide-react';
import { useState } from 'react';
import { formatDateTime } from '@/lib/date-utils';
import { formatCurrency } from '@/lib/format-utils';
import EmailVerification from '../../../Components/EmailVerification';
import type { EmailVerificationSettings } from '../../../Components/EmailVerification';
import StorefrontLayout from '../../../Layouts/StorefrontLayout';
import OrderStatusBadge from './components/OrderStatusBadge';
import type { GuestOrder } from './types';

interface Props {
    orders: GuestOrder[];
    emailVerification: EmailVerificationSettings;
}

export default function MyOrders({ orders, emailVerification }: Props) {
    const [emailDraft, setEmailDraft] = useState<string | null>(null);
    const email =
        emailDraft ??
        emailVerification.verifiedEmail ??
        emailVerification.pendingEmail ??
        '';
    const canClearAccess =
        orders.length > 0 ||
        Boolean(
            emailVerification.verifiedEmail || emailVerification.pendingEmail,
        );

    return (
        <StorefrontLayout subtitle="Riwayat pesanan">
            <Head title="Pesanan Saya" />
            <main className="mx-auto w-full max-w-[780px] px-4 py-8 sm:px-6 lg:py-12">
                <p className="sq-eyebrow">Riwayat Pelanggan</p>
                <h1 className="mt-3 font-editorial text-[clamp(2.25rem,4.5vw,3.25rem)] leading-[1.06] font-normal tracking-[-0.03em] text-[var(--sq-ink)]">
                    Pesanan saya
                </h1>
                <p className="mt-3 mb-8 text-base leading-6 text-[var(--sq-ink-muted)]">
                    {emailVerification.historyEnabled
                        ? 'Verifikasi email yang digunakan saat checkout untuk menemukan pesanan dari perangkat lain. Pesanan dari browser ini juga langsung tampil di bawah.'
                        : 'Pesanan yang dibuat di browser ini tersimpan selama sesi aktif Anda.'}
                </p>

                <div className="mb-8 empty:hidden">
                    <EmailVerification
                        settings={emailVerification}
                        purpose="history"
                        email={email}
                        onEmailChange={setEmailDraft}
                        canClearAccess={canClearAccess}
                    />
                </div>

                {orders.length === 0 ? (
                    <div className="sq-card-feature space-y-5 px-6 py-14 text-center">
                        <ReceiptText
                            className="mx-auto size-8 text-[var(--sq-ink)]"
                            aria-hidden="true"
                        />
                        <div className="space-y-1">
                            <h2 className="text-lg font-medium text-[var(--sq-ink)]">
                                Belum ada pesanan
                            </h2>
                            <p className="text-sm text-[var(--sq-ink-muted)]">
                                Pesanan yang Anda buat akan tampil di halaman
                                ini.
                            </p>
                        </div>
                        <Link href="/menu" className="sq-btn-primary">
                            Lihat Menu Toko
                        </Link>
                    </div>
                ) : (
                    <ul className="sq-card-composite divide-y divide-[var(--sq-hairline)] overflow-hidden">
                        {orders.map((order) => (
                            <li key={order.id}>
                                <Link
                                    href={'/my-orders/' + order.id}
                                    className="flex min-h-11 items-center gap-3 px-5 py-5 transition-colors hover:bg-[var(--sq-cream)] focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-[var(--sq-blue)] motion-reduce:transition-none sm:gap-4 sm:px-7"
                                >
                                    <div className="min-w-0 flex-1 space-y-2">
                                        <div className="flex flex-wrap items-center gap-2">
                                            <span className="font-public-mono text-sm font-medium wrap-anywhere text-[var(--sq-ink)]">
                                                #{order.orderCode}
                                            </span>
                                            <OrderStatusBadge
                                                status={order.status}
                                            />
                                        </div>
                                        <p className="text-xs text-[var(--sq-ink-muted)] sm:text-sm">
                                            {formatDateTime(order.createdAt)} |{' '}
                                            {order.tableNumber
                                                ? 'Meja ' + order.tableNumber
                                                : 'Bawa pulang'}
                                        </p>
                                    </div>
                                    <span className="shrink-0 font-public-mono text-sm font-medium text-[var(--sq-ink)] tabular-nums sm:text-base">
                                        {formatCurrency(order.grandTotal)}
                                    </span>
                                    <ChevronRight
                                        className="size-4 shrink-0 text-[var(--sq-ink-muted)]"
                                        aria-hidden="true"
                                    />
                                </Link>
                            </li>
                        ))}
                    </ul>
                )}
            </main>
        </StorefrontLayout>
    );
}
