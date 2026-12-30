import { Head, Link, router, usePage } from '@inertiajs/react';
import { ArrowLeft, ShoppingBag } from 'lucide-react';
import { useEffect, useId, useState } from 'react';
import { CouponCodeBox } from '@/components/coupon-code-box';
import { useCouponPreview } from '@/hooks/use-coupon-preview';
import type {
    Item,
    PaymentAvailability,
    PublicAppSettings,
    TaxOrderSettings,
} from '@/types';
import EmailVerification, {
    normalizeEmail,
} from '../../../Components/EmailVerification';
import type { EmailVerificationSettings } from '../../../Components/EmailVerification';
import { usePublicCart } from '../../../Hooks/use-public-cart';
import StorefrontLayout from '../../../Layouts/StorefrontLayout';
import CustomerForm from './components/CustomerForm';
import OrderSummary from './components/OrderSummary';
import PaymentMethod from './components/PaymentMethod';
import { useCheckout } from './use-checkout';

interface CheckoutProps {
    token: string | null;
    tableNumber: number | null;
    items: Item[];
    requestedItemIds: number[];
    taxSettings: TaxOrderSettings;
    paymentAvailability: PaymentAvailability;
    requireStorePin: boolean;
    requireOnlinePayment: boolean;
    emailVerification: EmailVerificationSettings;
}

export default function Checkout({
    token,
    tableNumber,
    items,
    requestedItemIds,
    taxSettings,
    paymentAvailability,
    requireStorePin,
    requireOnlinePayment,
    emailVerification,
}: CheckoutProps) {
    const { appSettings } = usePage<{ appSettings?: PublicAppSettings }>()
        .props;
    const discountsEnabled = Boolean(appSettings?.modules?.discounts);
    const formId = useId();
    const [emailBusy, setEmailBusy] = useState(false);
    const { cart, removeItem, resetCart, checkoutUrl } = usePublicCart(
        taxSettings.tax_rate_decimal,
        token,
    );
    const menuUrl = token ? '/order/' + encodeURIComponent(token) : '/menu';
    const missingIds = cart.some((item) => !requestedItemIds.includes(item.id));

    useEffect(() => {
        if (missingIds) {
            router.visit(checkoutUrl, { replace: true, preserveState: true });
        }
    }, [missingIds, checkoutUrl]);

    const products = new Map(items.map((item) => [item.id, item]));
    const currentCart = cart.map((entry) => {
        const item = products.get(entry.id);

        return item
            ? { ...item, quantity: entry.quantity }
            : { ...entry, stock: 0 };
    });
    const form = useCheckout(
        token,
        currentCart,
        paymentAvailability.non_cash_enabled,
        resetCart,
    );
    const coupon = useCouponPreview(
        'online_ordering',
        currentCart,
        discountsEnabled,
    );
    const available = currentCart.every(
        (entry) => entry.stock >= entry.quantity,
    );
    const canPay =
        form.data.paymentMethod === 'transfer'
            ? paymentAvailability.non_cash_enabled
            : paymentAvailability.cash_enabled && !requireOnlinePayment;
    const email =
        form.data.customerEmail ??
        emailVerification.verifiedEmail ??
        emailVerification.pendingEmail ??
        '';
    const address = normalizeEmail(email);
    const needsEmail =
        emailVerification.enabled &&
        (emailVerification.emailRequired || emailVerification.otpRequired);
    const canUseEmail =
        !needsEmail ||
        (address.length > 0 &&
            (!emailVerification.otpRequired ||
                emailVerification.verifiedEmail === address));
    const canPlaceOrder =
        available && canPay && canUseEmail && !form.processing && !emailBusy;
    const generalErrors = Object.entries(form.errors).filter(
        ([key]) => key !== 'customerEmail',
    );

    return (
        <StorefrontLayout menuUrl={menuUrl} subtitle="Checkout">
            <Head title="Checkout" />
            <main className="mx-auto w-full max-w-[1100px] px-4 py-8 sm:px-6 lg:px-10 lg:py-12">
                <Link href={menuUrl} className="sq-btn-outline px-4 text-sm">
                    <ArrowLeft className="size-4" aria-hidden="true" />
                    <span>Kembali ke Menu</span>
                </Link>

                <div className="mt-6 mb-8">
                    <p className="sq-eyebrow">Konfirmasi Pesanan</p>
                    <h1 className="mt-3 font-editorial text-[clamp(2.25rem,4.5vw,3.5rem)] leading-[1.06] font-normal tracking-[-0.03em] text-[var(--sq-ink)]">
                        Checkout
                    </h1>
                </div>

                {cart.length === 0 ? (
                    <div className="sq-card-feature space-y-5 px-6 py-14 text-center">
                        <ShoppingBag
                            className="mx-auto size-8 text-[var(--sq-ink)]"
                            aria-hidden="true"
                        />
                        <div className="space-y-1">
                            <p className="text-lg font-medium text-[var(--sq-ink)]">
                                Keranjang Anda masih kosong
                            </p>
                            <p className="text-sm text-[var(--sq-ink-muted)]">
                                Tambahkan menu terlebih dahulu sebelum
                                menyelesaikan checkout.
                            </p>
                        </div>
                        <Link href={menuUrl} className="sq-btn-primary">
                            Lihat Menu
                        </Link>
                    </div>
                ) : missingIds ? (
                    <div
                        role="status"
                        className="sq-card-feature px-6 py-10 text-center text-sm text-[var(--sq-ink-medium)]"
                    >
                        Memeriksa harga dan ketersediaan stok terbaru…
                    </div>
                ) : (
                    <div className="grid min-w-0 items-start gap-8 lg:grid-cols-[1fr_minmax(22rem,0.9fr)] lg:gap-10">
                        <div className="space-y-6">
                            <form
                                id={formId}
                                onSubmit={(event) => {
                                    if (!canPlaceOrder) {
                                        event.preventDefault();

                                        return;
                                    }

                                    form.submit(
                                        event,
                                        emailVerification.enabled
                                            ? address || null
                                            : null,
                                        coupon.appliedCoupon?.code ?? null,
                                    );
                                }}
                            >
                                <fieldset
                                    disabled={form.processing || emailBusy}
                                    className="min-w-0 space-y-6"
                                >
                                    <CustomerForm
                                        data={form.data}
                                        setData={form.setData}
                                        tableNumber={tableNumber}
                                        requireStorePin={requireStorePin}
                                    />
                                    <PaymentMethod
                                        availability={paymentAvailability}
                                        requireOnline={requireOnlinePayment}
                                        value={form.data.paymentMethod}
                                        onChange={(method) =>
                                            form.setData(
                                                'paymentMethod',
                                                method,
                                            )
                                        }
                                    />
                                </fieldset>
                            </form>
                            <EmailVerification
                                settings={emailVerification}
                                purpose="checkout"
                                email={email}
                                onEmailChange={form.setEmail}
                                emailError={form.errors.customerEmail}
                                onBusyChange={setEmailBusy}
                                disabled={form.processing}
                            />
                        </div>

                        <fieldset
                            disabled={form.processing || emailBusy}
                            className="sq-card-feature min-w-0 space-y-5 p-6 sm:p-8 lg:sticky lg:top-24"
                        >
                            <OrderSummary
                                cart={currentCart}
                                taxSettings={taxSettings}
                                discount={
                                    coupon.appliedCoupon?.discountAmount ?? 0
                                }
                                couponCode={coupon.appliedCoupon?.code ?? null}
                                removeItem={removeItem}
                            />
                            {discountsEnabled && (
                                <CouponCodeBox
                                    variant="public"
                                    codeInput={coupon.codeInput}
                                    onCodeChange={coupon.setCodeInput}
                                    appliedCoupon={coupon.appliedCoupon}
                                    loading={coupon.loading}
                                    error={coupon.error}
                                    onApply={coupon.applyCoupon}
                                    onRemove={coupon.removeCoupon}
                                    disabled={form.processing || emailBusy}
                                />
                            )}
                            {generalErrors.length > 0 && (
                                <div
                                    role="alert"
                                    className="space-y-1 rounded-[16px] border border-[var(--sq-critical)] bg-[var(--sq-canvas)] p-3.5 text-sm text-[var(--sq-critical)]"
                                >
                                    {generalErrors.map(([key, message]) => (
                                        <p key={key}>{message}</p>
                                    ))}
                                </div>
                            )}
                            <button
                                disabled={!canPlaceOrder}
                                form={formId}
                                type="submit"
                                className="sq-btn-primary min-h-12 w-full text-base"
                            >
                                {form.processing
                                    ? 'Memproses pesanan…'
                                    : 'Buat Pesanan'}
                            </button>
                            {canPay && (
                                <p className="text-center text-xs leading-5 text-[var(--sq-ink-muted)]">
                                    {form.data.paymentMethod === 'cash'
                                        ? 'Silakan bayar di kasir setelah pesanan dibuat.'
                                        : 'Pembayaran diselesaikan pada halaman berikutnya.'}
                                </p>
                            )}
                        </fieldset>
                    </div>
                )}
            </main>
        </StorefrontLayout>
    );
}
