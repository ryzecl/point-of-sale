import { router } from '@inertiajs/react';
import { useState } from 'react';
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
                setMessage('Memeriksa konfirmasi pembayaran…');
                router.reload({
                    only: ['order', 'paymentCheckout', 'paymentConfig'],
                });
            },
            onPending: () =>
                setMessage(
                    'Pembayaran sedang menunggu. Halaman ini akan diperbarui setelah terkonfirmasi.',
                ),
            onError: () =>
                setMessage(
                    'Pembayaran gagal diproses. Coba lagi atau minta bantuan staf.',
                ),
        });
    }

    return (
        <section className="space-y-4 border-t border-[var(--sq-hairline)] pt-5">
            <h2 className="text-base font-medium text-[var(--sq-ink)]">
                Selesaikan pembayaran
            </h2>
            {payment?.instructions && (
                <p className="text-sm leading-6 whitespace-pre-line text-[var(--sq-ink-muted)]">
                    {payment.instructions}
                </p>
            )}
            {payment?.flow === 'qr_display' && payment.qrImageUrl ? (
                <div className="space-y-3">
                    <div className="rounded-[20px] bg-white p-4">
                        <img
                            src={payment.qrImageUrl}
                            alt="Kode QRIS pembayaran toko"
                            className="mx-auto max-h-72 max-w-full"
                        />
                    </div>
                    <p className="text-sm text-[var(--sq-ink-muted)]">
                        Tunjukkan bukti pembayaran Anda kepada staf untuk
                        konfirmasi.
                    </p>
                </div>
            ) : payment?.flow === 'redirect_url' &&
              payment.checkoutUrl &&
              /^https:\/\//i.test(payment.checkoutUrl) ? (
                <a
                    href={payment.checkoutUrl}
                    rel="noreferrer"
                    className="sq-btn-primary w-full"
                >
                    Buka Halaman Pembayaran
                </a>
            ) : snapToken && paymentConfig?.configured && !loadFailed ? (
                <button
                    type="button"
                    onClick={openPayment}
                    disabled={!isLoaded}
                    className="sq-btn-primary w-full"
                >
                    {isLoaded ? 'Bayar Sekarang' : 'Memuat pembayaran…'}
                </button>
            ) : (
                <p className="text-sm text-[var(--sq-ink-muted)]">
                    Silakan minta bantuan kasir untuk menyelesaikan pembayaran
                    pesanan ini.
                </p>
            )}
            {message && (
                <p
                    role="status"
                    className="rounded-[16px] bg-[var(--sq-cream)] px-4 py-3 text-sm text-[var(--sq-ink)]"
                >
                    {message}
                </p>
            )}
        </section>
    );
}
