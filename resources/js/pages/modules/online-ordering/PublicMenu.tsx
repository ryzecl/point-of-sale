import { Head, router, usePage } from '@inertiajs/react';
import { AlertCircle, CheckCircle2 } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { useCart } from '@/hooks/use-cart';
import { useMidtransSnap } from '@/hooks/use-midtrans-snap';
import { formatCurrency } from '@/lib/format-utils';
import type {
    Category,
    Item,
    OrderSuccessData,
    PaymentAvailability,
    PaymentClientConfig,
    PublicAppSettings,
    TaxOrderSettings,
} from '@/types';
import { PublicCartPanel } from './components/PublicCartPanel';
import { PublicCatalogGrid } from './components/PublicCatalogGrid';
import { StorefrontHeader } from './components/StorefrontHeader';

interface PublicMenuProps {
    tokenValid: boolean;
    token: string;
    tableNumber: number | null;
    items: { data: Item[] } | Item[];
    categories: { data: Category[] } | Category[];
    taxSettings: TaxOrderSettings;
    paymentConfig: PaymentClientConfig;
    paymentAvailability: PaymentAvailability;
    requireStorePin: boolean;
}

export default function PublicMenu({
    tokenValid,
    token,
    tableNumber,
    items,
    categories,
    taxSettings,
    paymentConfig,
    paymentAvailability,
    requireStorePin,
}: PublicMenuProps) {
    const { name, appSettings, flash } = usePage<{
        name?: string;
        appSettings?: PublicAppSettings;
        flash?: { orderSuccess?: OrderSuccessData };
    }>().props;

    const storeName = appSettings?.store.name ?? name ?? 'Point of Sale';
    const itemList = useMemo(
        () => (Array.isArray(items) ? items : items.data),
        [items],
    );
    const categoryList = useMemo(
        () => (Array.isArray(categories) ? categories : categories.data),
        [categories],
    );

    const [selectedCategory, setSelectedCategory] = useState<string>('all');
    const [customerName, setCustomerName] = useState('');
    const [note, setNote] = useState('');
    const [storePin, setStorePin] = useState('');
    const [paymentMethod, setPaymentMethod] = useState<'cash' | 'transfer'>(
        paymentAvailability.non_cash_enabled ? 'transfer' : 'cash',
    );
    const [submitting, setSubmitting] = useState(false);
    const [submittedOrder, setSubmittedOrder] =
        useState<OrderSuccessData | null>(null);

    const {
        cart,
        addToCart,
        decrementItem,
        resetCart,
        subtotal,
        tax,
        grandTotal,
    } = useCart(taxSettings.tax_rate_decimal);

    const isMidtransActive =
        paymentAvailability.non_cash_enabled &&
        paymentConfig.flow === 'snap_popup';

    const { pay: snapPay, isLoaded: isSnapLoaded } = useMidtransSnap({
        clientKey: paymentConfig.clientKey,
        snapUrl: paymentConfig.snapUrl,
        enabled: isMidtransActive,
    });

    const processedOrderRef = useRef<string | null>(null);
    const orderSuccess = flash?.orderSuccess;

    useEffect(() => {
        if (
            !orderSuccess ||
            processedOrderRef.current === orderSuccess.orderCode
        ) {
            return;
        }

        const flow = orderSuccess.paymentCheckout?.flow;
        const snapToken =
            orderSuccess.paymentCheckout?.snapToken ?? orderSuccess.snapToken;

        if (flow === 'snap_popup' && snapToken) {
            if (!isSnapLoaded) {
                return;
            }

            processedOrderRef.current = orderSuccess.orderCode;

            setTimeout(() => {
                setSubmittedOrder(orderSuccess);
                resetCart();

                snapPay(snapToken, {
                    onSuccess: () => {
                        toast.success(
                            `Payment confirmed for #${orderSuccess.orderCode}.`,
                        );
                    },
                    onPending: () => {
                        toast.info(
                            'Payment is still pending. Please complete it soon.',
                        );
                    },
                    onError: () => {
                        toast.error(
                            'Payment was not completed. Please ask staff for help.',
                        );
                    },
                });
            }, 0);
        } else {
            processedOrderRef.current = orderSuccess.orderCode;

            setTimeout(() => {
                setSubmittedOrder(orderSuccess);
                resetCart();
            }, 0);
        }
    }, [orderSuccess, snapPay, isSnapLoaded, resetCart]);

    const filteredItems = useMemo(() => {
        if (selectedCategory === 'all') {
            return itemList;
        }

        return itemList.filter(
            (item) => String(item.category_id) === selectedCategory,
        );
    }, [itemList, selectedCategory]);

    const cartMap = useMemo(() => {
        const map = new Map<number, number>();

        for (const entry of cart) {
            map.set(entry.id, entry.quantity);
        }

        return map;
    }, [cart]);

    const totalCartCount = useMemo(
        () => cart.reduce((sum, entry) => sum + entry.quantity, 0),
        [cart],
    );

    const handleSubmitOrder = () => {
        if (cart.length === 0 || customerName.trim() === '' || submitting) {
            return;
        }

        setSubmitting(true);

        router.post(
            `/order/${token}`,
            {
                customerName: customerName.trim(),
                paymentMethod,
                note: note.trim() || null,
                storePin: requireStorePin ? storePin.trim() : undefined,
                cart: cart.map((entry) => ({
                    id: entry.id,
                    quantity: entry.quantity,
                })),
            },
            {
                preserveScroll: true,
                onError: (errors) => {
                    toast.error(
                        errors.message ||
                            errors.customerName ||
                            errors.storePin ||
                            errors.paymentMethod ||
                            'Failed to submit order.',
                    );
                },
                onFinish: () => setSubmitting(false),
            },
        );
    };

    if (!tokenValid) {
        return (
            <div className="flex min-h-screen items-center justify-center bg-background p-4 text-foreground">
                <Head title={`Order Unavailable - ${storeName}`} />
                <div className="max-w-md space-y-3 rounded-xl border border-border bg-card p-6 text-center">
                    <AlertCircle
                        className="mx-auto size-8 text-destructive"
                        aria-hidden="true"
                    />
                    <h1 className="font-heading text-xl font-bold">
                        Table link expired or unavailable
                    </h1>
                    <p className="text-sm leading-6 text-muted-foreground">
                        This ordering link is no longer active. Please ask our
                        staff for a fresh QR code or order at the counter.
                    </p>
                </div>
            </div>
        );
    }

    if (submittedOrder) {
        return (
            <div className="flex min-h-screen items-center justify-center bg-background p-4 text-foreground">
                <Head title={`Order Submitted - ${storeName}`} />
                <div className="w-full max-w-md space-y-5 rounded-xl border border-border bg-card p-6">
                    <div className="space-y-2 text-center">
                        <CheckCircle2
                            className="mx-auto size-10 text-emerald-700 dark:text-emerald-400"
                            aria-hidden="true"
                        />
                        <h1 className="font-heading text-xl font-bold">
                            Order Received
                        </h1>
                        <p className="font-mono text-sm font-semibold text-foreground">
                            #{submittedOrder.orderCode}
                        </p>
                        <p className="text-sm text-muted-foreground">
                            {submittedOrder.message}
                        </p>
                    </div>

                    {submittedOrder.paymentCheckout?.flow === 'qr_display' &&
                        submittedOrder.paymentCheckout.qrImageUrl && (
                            <div className="flex justify-center rounded-lg border border-border bg-white p-4">
                                <img
                                    src={
                                        submittedOrder.paymentCheckout
                                            .qrImageUrl
                                    }
                                    alt="Store QRIS payment code"
                                    className="max-h-60 w-auto object-contain"
                                />
                            </div>
                        )}

                    <div className="space-y-1.5 rounded-lg border border-border bg-muted/40 p-4 font-mono text-xs tabular-nums">
                        <div className="flex justify-between">
                            <span className="text-zinc-600 dark:text-zinc-300">
                                Table
                            </span>
                            <span>{submittedOrder.tableNumber}</span>
                        </div>
                        <div className="flex justify-between">
                            <span className="text-zinc-600 dark:text-zinc-300">
                                Total
                            </span>
                            <span className="font-bold">
                                {formatCurrency(submittedOrder.grandTotal)}
                            </span>
                        </div>
                    </div>

                    <Button
                        type="button"
                        variant="outline"
                        className="min-h-11 w-full"
                        onClick={() => {
                            setSubmittedOrder(null);
                            setCustomerName('');
                            setNote('');
                        }}
                    >
                        Place Another Order
                    </Button>
                </div>
            </div>
        );
    }

    return (
        <div className="min-h-screen bg-background text-foreground">
            <Head title={`Order Table ${tableNumber} - ${storeName}`} />

            <StorefrontHeader
                storeName={storeName}
                subtitle={`Table ${tableNumber} Self-Order`}
                cartCount={totalCartCount}
                onCartClick={() =>
                    document
                        .getElementById('public-cart-panel')
                        ?.scrollIntoView({ behavior: 'smooth' })
                }
            />

            <main className="mx-auto grid max-w-6xl gap-6 px-4 py-6 sm:px-6 lg:grid-cols-12">
                <section className="space-y-4 lg:col-span-8">
                    <div className="flex flex-wrap gap-2">
                        <button
                            type="button"
                            aria-pressed={selectedCategory === 'all'}
                            onClick={() => setSelectedCategory('all')}
                            className={`min-h-10 rounded-md border px-3.5 text-sm font-medium transition-colors focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none ${
                                selectedCategory === 'all'
                                    ? 'border-primary bg-primary text-primary-foreground'
                                    : 'border-border bg-card text-foreground hover:bg-muted'
                            }`}
                        >
                            All Menu
                        </button>
                        {categoryList.map((cat) => {
                            const active = selectedCategory === String(cat.id);

                            return (
                                <button
                                    key={cat.id}
                                    type="button"
                                    aria-pressed={active}
                                    onClick={() =>
                                        setSelectedCategory(String(cat.id))
                                    }
                                    className={`min-h-10 rounded-md border px-3.5 text-sm font-medium capitalize transition-colors focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none ${
                                        active
                                            ? 'border-primary bg-primary text-primary-foreground'
                                            : 'border-border bg-card text-foreground hover:bg-muted'
                                    }`}
                                >
                                    {cat.cat_name}
                                </button>
                            );
                        })}
                    </div>

                    <PublicCatalogGrid
                        items={filteredItems}
                        cartMap={cartMap}
                        onAdd={addToCart}
                        onDecrement={decrementItem}
                    />
                </section>

                <aside className="lg:col-span-4">
                    <PublicCartPanel
                        cart={cart}
                        subtotal={subtotal}
                        tax={tax}
                        grandTotal={grandTotal}
                        taxSettings={taxSettings}
                        paymentAvailability={paymentAvailability}
                        requireStorePin={requireStorePin}
                        storePin={storePin}
                        onStorePinChange={setStorePin}
                        customerName={customerName}
                        onCustomerNameChange={setCustomerName}
                        note={note}
                        onNoteChange={setNote}
                        paymentMethod={paymentMethod}
                        onPaymentMethodChange={setPaymentMethod}
                        submitting={submitting}
                        onSubmit={handleSubmitOrder}
                    />
                </aside>
            </main>
        </div>
    );
}
