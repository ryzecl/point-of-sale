import { Head, Link } from '@inertiajs/react';
import { ChevronRight, ReceiptText } from 'lucide-react';
import { useState } from 'react';
import { Button } from '@/components/ui/button';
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
        <StorefrontLayout subtitle="Order history">
            <Head title="My orders" />
            <main className="mx-auto w-full max-w-3xl px-4 py-8 sm:px-6 sm:py-12">
                <h1 className="text-3xl font-semibold tracking-tight">
                    My orders
                </h1>
                <p className="mt-2 mb-7 text-sm text-muted-foreground">
                    {emailVerification.historyEnabled
                        ? 'Verify the email used at checkout to find orders from other devices. Orders placed in this browser are also listed here.'
                        : 'Orders placed in this browser are available until your session ends.'}
                </p>
                <div className="mb-6 empty:hidden">
                    <EmailVerification
                        settings={emailVerification}
                        purpose="history"
                        email={email}
                        onEmailChange={setEmailDraft}
                        canClearAccess={canClearAccess}
                    />
                </div>
                {orders.length === 0 ? (
                    <div className="space-y-4 rounded-xl border border-border px-4 py-14 text-center">
                        <ReceiptText
                            className="mx-auto size-8"
                            aria-hidden="true"
                        />
                        <h2 className="text-lg font-semibold">No orders yet</h2>
                        <Button asChild className="min-h-11">
                            <Link href="/menu">Browse menu</Link>
                        </Button>
                    </div>
                ) : (
                    <ul className="divide-y divide-border rounded-xl border border-border bg-card">
                        {orders.map((order) => (
                            <li key={order.id}>
                                <Link
                                    href={'/my-orders/' + order.id}
                                    className="flex items-center gap-2 rounded-lg px-4 py-5 transition-colors hover:bg-muted/40 sm:gap-4 sm:px-6"
                                >
                                    <div className="min-w-0 flex-1 space-y-2">
                                        <div className="flex flex-wrap items-center gap-2">
                                            <span className="font-mono text-sm font-semibold wrap-anywhere">
                                                #{order.orderCode}
                                            </span>
                                            <OrderStatusBadge
                                                status={order.status}
                                            />
                                        </div>
                                        <p className="text-xs text-muted-foreground sm:text-sm">
                                            {formatDateTime(order.createdAt)} ·{' '}
                                            {order.tableNumber
                                                ? 'Table ' + order.tableNumber
                                                : 'Takeaway'}
                                        </p>
                                    </div>
                                    <span className="text-sm font-semibold tabular-nums sm:text-base">
                                        {formatCurrency(order.grandTotal)}
                                    </span>
                                    <ChevronRight
                                        className="size-4 shrink-0"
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
