import { router } from '@inertiajs/react';
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { useMidtransSnap } from '@/hooks/use-midtrans-snap';
import type { PaymentProps } from '../types';

export default function PendingPayment({
    paymentCheckout: payment,
    paymentConfig,
}: PaymentProps) {
    const [message, setMessage] = useState('');
    const snapToken = payment?.flow === 'snap_popup' ? payment.snapToken : null;
    const { pay, isLoaded, loadFailed } = useMidtransSnap({
        enabled: Boolean(snapToken && paymentConfig?.configured),
        clientKey: paymentConfig?.clientKey,
        snapUrl: paymentConfig?.snapUrl,
    });

    function openPayment() {
        if (!snapToken) {
            return;
        }

        setMessage('');
        pay(snapToken, {
            onSuccess: () => {
                setMessage('Checking payment confirmation…');
                router.reload({
                    only: ['order', 'paymentCheckout', 'paymentConfig'],
                });
            },
            onPending: () =>
                setMessage(
                    'Payment is pending. This page will update after confirmation.',
                ),
            onError: () =>
                setMessage('Payment failed. Try again or ask staff for help.'),
        });
    }

    return (
        <section className="space-y-3 border-t border-border pt-5">
            <h2 className="text-base font-semibold">Complete payment</h2>
            {payment?.instructions && (
                <p className="text-sm whitespace-pre-line">
                    {payment.instructions}
                </p>
            )}
            {payment?.flow === 'qr_display' && payment.qrImageUrl ? (
                <div className="space-y-3">
                    <img
                        src={payment.qrImageUrl}
                        alt="Store QRIS payment code"
                        className="mx-auto max-h-72 max-w-full rounded-lg bg-white p-3"
                    />
                    <p className="text-sm text-muted-foreground">
                        Show your payment receipt to staff for confirmation.
                    </p>
                </div>
            ) : payment?.flow === 'redirect_url' &&
              payment.checkoutUrl &&
              /^https:\/\//i.test(payment.checkoutUrl) ? (
                <Button asChild className="min-h-11 w-full">
                    <a href={payment.checkoutUrl} rel="noreferrer">
                        Open payment page
                    </a>
                </Button>
            ) : snapToken && paymentConfig?.configured && !loadFailed ? (
                <Button
                    type="button"
                    onClick={openPayment}
                    disabled={!isLoaded}
                    className="min-h-11 w-full"
                >
                    {isLoaded ? 'Pay now' : 'Loading payment…'}
                </Button>
            ) : (
                <p className="text-sm">
                    Ask the cashier to help you pay for this order.
                </p>
            )}
            {message && (
                <p role="status" className="text-sm">
                    {message}
                </p>
            )}
        </section>
    );
}
