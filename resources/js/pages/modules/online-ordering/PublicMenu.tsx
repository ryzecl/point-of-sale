import { Head, router, usePage } from '@inertiajs/react';
import {
    AlertCircle,
    CheckCircle2,
    Minus,
    Plus,
    QrCode,
    ShoppingBag,
} from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { toast } from 'sonner';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { useCart } from '@/hooks/use-cart';
import { useMidtransSnap } from '@/hooks/use-midtrans-snap';
import { formatCurrency } from '@/lib/format-utils';
import { getStockBadgeClass } from '@/lib/status-styles';
import type {
    Category,
    Item,
    OrderSuccessData,
    PaymentAvailability,
    PaymentClientConfig,
    PublicAppSettings,
    TaxOrderSettings,
} from '@/types';

interface PublicMenuProps {
    tokenValid: boolean;
    token: string;
    tableNumber: number | null;
    items: { data: Item[] } | Item[];
    categories: { data: Category[] } | Category[];
    taxSettings: TaxOrderSettings;
    paymentConfig: PaymentClientConfig;
    paymentAvailability: PaymentAvailability;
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

            <header className="sticky top-0 z-40 border-b border-border bg-background/95">
                <div className="mx-auto flex h-16 max-w-5xl items-center justify-between gap-3 px-4">
                    <div className="min-w-0">
                        <p className="truncate font-heading text-base font-bold tracking-tight">
                            {storeName}
                        </p>
                        <p className="font-mono text-xs text-muted-foreground tabular-nums">
                            Table {tableNumber} Self-Order
                        </p>
                    </div>
                    <Badge variant="outline" className="font-mono text-xs">
                        {cart.reduce((sum, entry) => sum + entry.quantity, 0)}{' '}
                        items
                    </Badge>
                </div>
            </header>

            <main className="mx-auto grid max-w-5xl gap-6 px-4 py-6 lg:grid-cols-12">
                <section className="space-y-4 lg:col-span-7">
                    <div className="flex flex-wrap gap-2">
                        <button
                            type="button"
                            aria-pressed={selectedCategory === 'all'}
                            onClick={() => setSelectedCategory('all')}
                            className={`min-h-11 rounded-md border px-3.5 text-sm font-medium transition-colors focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none ${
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
                                    className={`min-h-11 rounded-md border px-3.5 text-sm font-medium transition-colors focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none ${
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

                    <div className="grid gap-3 sm:grid-cols-2">
                        {filteredItems.map((item) => {
                            const inCart = cartMap.get(item.id) ?? 0;
                            const outOfStock = item.stock <= 0;

                            return (
                                <article
                                    key={item.id}
                                    className="flex flex-col justify-between gap-3 rounded-xl border border-border bg-card p-4"
                                >
                                    <div className="space-y-1.5">
                                        <div className="flex items-start justify-between gap-2">
                                            <h2 className="font-heading text-sm font-semibold text-foreground capitalize">
                                                {item.name}
                                            </h2>
                                            <Badge
                                                className={`shrink-0 font-mono text-[10px] ${getStockBadgeClass(item.stock, item.min_stock)}`}
                                            >
                                                {outOfStock
                                                    ? 'Sold out'
                                                    : `${item.stock} left`}
                                            </Badge>
                                        </div>
                                        {item.description && (
                                            <p className="line-clamp-2 text-xs text-muted-foreground">
                                                {item.description}
                                            </p>
                                        )}
                                        <p className="font-mono text-sm font-bold tabular-nums">
                                            {formatCurrency(Number(item.price))}
                                        </p>
                                    </div>

                                    {outOfStock ? (
                                        <Button
                                            type="button"
                                            variant="outline"
                                            disabled
                                            className="min-h-11 w-full"
                                        >
                                            Sold out
                                        </Button>
                                    ) : inCart > 0 ? (
                                        <div className="flex items-center justify-between gap-2">
                                            <Button
                                                type="button"
                                                variant="outline"
                                                size="icon"
                                                className="h-11 w-11"
                                                onClick={() =>
                                                    decrementItem(item.id)
                                                }
                                                aria-label={`Remove one ${item.name}`}
                                            >
                                                <Minus className="size-4" />
                                            </Button>
                                            <span className="font-mono text-sm font-bold tabular-nums">
                                                {inCart}
                                            </span>
                                            <Button
                                                type="button"
                                                variant="outline"
                                                size="icon"
                                                className="h-11 w-11"
                                                disabled={inCart >= item.stock}
                                                onClick={() => addToCart(item)}
                                                aria-label={`Add one ${item.name}`}
                                            >
                                                <Plus className="size-4" />
                                            </Button>
                                        </div>
                                    ) : (
                                        <Button
                                            type="button"
                                            variant="outline"
                                            className="min-h-11 w-full gap-1.5"
                                            onClick={() => addToCart(item)}
                                        >
                                            <Plus className="size-4" />
                                            Add
                                        </Button>
                                    )}
                                </article>
                            );
                        })}
                    </div>
                </section>

                <aside className="lg:col-span-5">
                    <div className="sticky top-20 space-y-4 rounded-xl border border-border bg-card p-5">
                        <div className="flex items-center gap-2 border-b border-border pb-3">
                            <ShoppingBag
                                className="size-5"
                                aria-hidden="true"
                            />
                            <h2 className="font-heading text-base font-semibold">
                                Your Order
                            </h2>
                        </div>

                        {cart.length === 0 ? (
                            <p className="py-4 text-sm text-muted-foreground">
                                Select menu items on the left to start your
                                order.
                            </p>
                        ) : (
                            <>
                                <ul className="divide-y divide-border">
                                    {cart.map((entry) => (
                                        <li
                                            key={entry.id}
                                            className="flex items-center justify-between gap-2 py-2.5 text-sm"
                                        >
                                            <div className="min-w-0">
                                                <p className="truncate font-medium capitalize">
                                                    {entry.name}
                                                </p>
                                                <p className="font-mono text-xs text-muted-foreground tabular-nums">
                                                    {entry.quantity} x{' '}
                                                    {formatCurrency(
                                                        Number(entry.price),
                                                    )}
                                                </p>
                                            </div>
                                            <span className="shrink-0 font-mono font-semibold tabular-nums">
                                                {formatCurrency(
                                                    Number(entry.price) *
                                                        entry.quantity,
                                                )}
                                            </span>
                                        </li>
                                    ))}
                                </ul>

                                <div className="space-y-1.5 border-t border-border pt-3 font-mono text-sm tabular-nums">
                                    <div className="flex justify-between text-muted-foreground">
                                        <span>Subtotal</span>
                                        <span>{formatCurrency(subtotal)}</span>
                                    </div>
                                    {taxSettings.tax_enabled && (
                                        <div className="flex justify-between text-muted-foreground">
                                            <span>
                                                {taxSettings.tax_label} (
                                                {taxSettings.tax_rate}%)
                                            </span>
                                            <span>{formatCurrency(tax)}</span>
                                        </div>
                                    )}
                                    <div className="flex justify-between border-t border-border pt-2 text-base font-bold text-foreground">
                                        <span>Total</span>
                                        <span>
                                            {formatCurrency(grandTotal)}
                                        </span>
                                    </div>
                                </div>

                                <div className="space-y-3 border-t border-border pt-3">
                                    <div className="space-y-1.5">
                                        <Label
                                            htmlFor="public-customer-name"
                                            required
                                        >
                                            Your Name
                                        </Label>
                                        <Input
                                            id="public-customer-name"
                                            value={customerName}
                                            onChange={(e) =>
                                                setCustomerName(e.target.value)
                                            }
                                            placeholder="Enter your name"
                                            className="h-11 text-base md:text-sm"
                                        />
                                    </div>

                                    <div className="space-y-1.5">
                                        <Label htmlFor="public-order-note">
                                            Order Note (Optional)
                                        </Label>
                                        <Textarea
                                            id="public-order-note"
                                            value={note}
                                            onChange={(e) =>
                                                setNote(e.target.value)
                                            }
                                            placeholder="Less ice, no spice..."
                                            className="min-h-20 text-base md:text-sm"
                                        />
                                    </div>

                                    <div className="grid grid-cols-2 gap-2">
                                        {paymentAvailability.non_cash_enabled && (
                                            <button
                                                type="button"
                                                aria-pressed={
                                                    paymentMethod === 'transfer'
                                                }
                                                onClick={() =>
                                                    setPaymentMethod('transfer')
                                                }
                                                className={`flex min-h-11 items-center justify-center gap-1.5 rounded-md border px-2 text-xs font-medium ${
                                                    paymentMethod === 'transfer'
                                                        ? 'border-primary bg-primary text-primary-foreground'
                                                        : 'border-border bg-background text-foreground'
                                                }`}
                                            >
                                                <QrCode
                                                    className="size-3.5"
                                                    aria-hidden="true"
                                                />
                                                Pay Online
                                            </button>
                                        )}
                                        {paymentAvailability.cash_enabled && (
                                            <button
                                                type="button"
                                                aria-pressed={
                                                    paymentMethod === 'cash'
                                                }
                                                onClick={() =>
                                                    setPaymentMethod('cash')
                                                }
                                                className={`flex min-h-11 items-center justify-center rounded-md border px-2 text-xs font-medium ${
                                                    paymentMethod === 'cash'
                                                        ? 'border-primary bg-primary text-primary-foreground'
                                                        : 'border-border bg-background text-foreground'
                                                }`}
                                            >
                                                Pay at Cashier
                                            </button>
                                        )}
                                    </div>

                                    <Button
                                        type="button"
                                        disabled={
                                            submitting ||
                                            customerName.trim() === ''
                                        }
                                        onClick={handleSubmitOrder}
                                        className="min-h-11 w-full bg-emerald-700 font-semibold text-white hover:bg-emerald-800 dark:bg-emerald-700 dark:hover:bg-emerald-600"
                                    >
                                        {submitting
                                            ? 'Submitting Order…'
                                            : 'Submit Order'}
                                    </Button>
                                </div>
                            </>
                        )}
                    </div>
                </aside>
            </main>
        </div>
    );
}
