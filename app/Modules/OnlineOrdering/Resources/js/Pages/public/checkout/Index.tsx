import { Head, Link, router, usePage } from '@inertiajs/react';
import { ArrowLeft, ShoppingBag } from 'lucide-react';
import { useEffect, useId, useState } from 'react';
import { CouponCodeBox } from '@/components/coupon-code-box';
import { Button } from '@/components/ui/button';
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

    // A direct visit or a restored history entry may not have the current cart IDs.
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
            <main className="mx-auto w-full max-w-5xl px-4 py-6 sm:px-6 sm:py-10">
                <Link
                    href={menuUrl}
                    className="inline-flex min-h-11 items-center gap-2 text-sm font-medium hover:underline"
                >
                    <ArrowLeft className="size-4" aria-hidden="true" />
                    Back to menu
                </Link>
                <h1 className="mt-2 mb-7 text-3xl font-semibold tracking-tight">
                    Checkout
                </h1>
                {cart.length === 0 ? (
                    <div className="space-y-4 rounded-xl border border-border px-5 py-14 text-center">
                        <ShoppingBag
                            className="mx-auto size-7"
                            aria-hidden="true"
                        />
                        <p>Your cart is empty.</p>
                        <Button asChild className="min-h-11">
                            <Link href={menuUrl}>Browse menu</Link>
                        </Button>
                    </div>
                ) : missingIds ? (
                    <p role="status">Checking prices and stock…</p>
                ) : (
                    <div className="grid min-w-0 items-start gap-8 md:grid-cols-[1fr_minmax(20rem,0.9fr)] md:gap-12">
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
                            className="min-w-0 space-y-5 rounded-xl border border-border bg-card p-5 sm:p-6"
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
                                    className="space-y-1 text-sm text-destructive"
                                >
                                    {generalErrors.map(([key, message]) => (
                                        <p key={key}>{message}</p>
                                    ))}
                                </div>
                            )}
                            <Button
                                disabled={!canPlaceOrder}
                                form={formId}
                                type="submit"
                                className="min-h-12 w-full text-base"
                            >
                                {form.processing
                                    ? 'Placing order…'
                                    : 'Place order'}
                            </Button>
                            {canPay && (
                                <p className="text-center text-xs text-muted-foreground">
                                    {form.data.paymentMethod === 'cash'
                                        ? 'Pay at the counter after placing your order.'
                                        : 'Complete payment on the next screen.'}
                                </p>
                            )}
                        </fieldset>
                    </div>
                )}
            </main>
        </StorefrontLayout>
    );
}
