import { Head, Link, router, usePage } from '@inertiajs/react';
import { CheckCircle2, Search, X } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { toast } from 'sonner';
import { ActiveFilterChips } from '@/components/active-filter-chips';
import {
    buildItemFilterChips,
    ItemFiltersBar,
} from '@/components/item-filters-bar';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useCart } from '@/hooks/use-cart';
import { useFilter } from '@/hooks/use-filter';
import { useMidtransSnap } from '@/hooks/use-midtrans-snap';
import { formatCurrency } from '@/lib/format-utils';
import { dashboard, login } from '@/routes';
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

interface PublicStorefrontProps {
    basePath: string;
    items: {
        data: Item[];
        meta: {
            current_page: number;
            last_page: number;
            from: number;
            to: number;
            total: number;
            per_page: number;
        };
    };
    categories: { data: Category[] } | Category[];
    filters?: {
        search?: string;
        category_id?: string;
        min_price?: string;
        max_price?: string;
        stock_status?: string;
        perPage?: string;
    };
    taxSettings: TaxOrderSettings;
    paymentConfig: PaymentClientConfig;
    paymentAvailability: PaymentAvailability;
    requireOnlinePayment: boolean;
    checkoutAllowed: boolean;
    requireStorePin: boolean;
}

export default function PublicStorefront({
    basePath,
    items,
    categories,
    filters = {},
    taxSettings,
    paymentConfig,
    paymentAvailability,
    requireOnlinePayment,
    checkoutAllowed,
    requireStorePin,
}: PublicStorefrontProps) {
    const { name, appSettings, auth, flash } = usePage<{
        name?: string;
        appSettings?: PublicAppSettings;
        auth?: { user?: unknown };
        flash?: { orderSuccess?: OrderSuccessData };
    }>().props;

    const storeName = appSettings?.store.name ?? name ?? 'Point of Sale';
    const isAuthenticated = Boolean(auth?.user);
    const categoryList = useMemo(
        () => (Array.isArray(categories) ? categories : categories.data),
        [categories],
    );

    const { search, setSearch, applyFilters, handleReset } = useFilter({
        routeName: basePath,
        initialFilters: filters,
    });

    const [orderType, setOrderType] = useState<'takeaway' | 'dine_in'>(
        'takeaway',
    );
    const [tableNumber, setTableNumber] = useState('');
    const [customerName, setCustomerName] = useState('');
    const [note, setNote] = useState('');
    const [storePin, setStorePin] = useState('');
    const [paymentMethod, setPaymentMethod] = useState<'cash' | 'transfer'>(
        requireOnlinePayment || paymentAvailability.non_cash_enabled
            ? 'transfer'
            : 'cash',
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
                            'Payment was not completed. Please contact staff.',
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
            '/menu/order',
            {
                customerName: customerName.trim(),
                orderType,
                tableNumber:
                    orderType === 'dine_in' ? Number(tableNumber) : null,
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
                            errors.tableNumber ||
                            errors.storePin ||
                            errors.paymentMethod ||
                            'Failed to submit order.',
                    );
                },
                onFinish: () => setSubmitting(false),
            },
        );
    };

    const handlePageChange = (page: number) => {
        router.get(
            basePath,
            { ...filters, page },
            { preserveState: true, replace: true, preserveScroll: true },
        );
    };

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
                        {submittedOrder.tableNumber > 0 && (
                            <div className="flex justify-between">
                                <span className="text-zinc-600 dark:text-zinc-300">
                                    Table
                                </span>
                                <span>{submittedOrder.tableNumber}</span>
                            </div>
                        )}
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
                        Order More Items
                    </Button>
                </div>
            </div>
        );
    }

    return (
        <div className="flex min-h-screen flex-col bg-background text-foreground">
            <Head title={`${storeName} - Order Online`} />

            <StorefrontHeader
                storeName={storeName}
                subtitle={
                    checkoutAllowed ? 'Online Storefront' : 'Menu Preview Only'
                }
                cartCount={totalCartCount}
                onCartClick={
                    checkoutAllowed
                        ? () =>
                              document
                                  .getElementById('public-cart-panel')
                                  ?.scrollIntoView({ behavior: 'smooth' })
                        : undefined
                }
            />

            <main className="mx-auto grid w-full max-w-6xl flex-1 gap-6 px-4 py-6 sm:px-6 lg:grid-cols-12">
                <section
                    className={`space-y-4 ${
                        checkoutAllowed ? 'lg:col-span-8' : 'lg:col-span-12'
                    }`}
                >
                    {!checkoutAllowed && (
                        <div className="rounded-lg border border-border bg-muted/50 p-3.5 text-sm text-zinc-700 dark:text-zinc-200">
                            Menu preview only. Scan the QR code on your table
                            inside the store to place an order.
                        </div>
                    )}
                    <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                        <div>
                            <h1 className="font-heading text-2xl font-bold tracking-tight text-foreground">
                                Order Menu
                            </h1>
                            {appSettings?.store.address && (
                                <p className="text-xs text-muted-foreground">
                                    {appSettings.store.address}
                                </p>
                            )}
                        </div>

                        <div className="flex flex-wrap items-center gap-2">
                            <div className="relative w-full sm:w-60">
                                <Search
                                    className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
                                    aria-hidden="true"
                                />
                                <Input
                                    value={search}
                                    onChange={(e) => setSearch(e.target.value)}
                                    placeholder="Search menu…"
                                    className="h-10 pr-9 pl-9 text-base md:text-sm"
                                />
                                {search && (
                                    <button
                                        type="button"
                                        onClick={() =>
                                            applyFilters({ search: undefined })
                                        }
                                        aria-label="Clear search"
                                        className="absolute top-1/2 right-2.5 -translate-y-1/2 rounded-sm p-0.5 text-muted-foreground hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
                                    >
                                        <X
                                            className="size-3.5"
                                            aria-hidden="true"
                                        />
                                    </button>
                                )}
                            </div>

                            <ItemFiltersBar
                                categories={categoryList}
                                filters={filters}
                                onFilter={applyFilters}
                                onReset={handleReset}
                                hideCategory
                            />
                        </div>
                    </div>

                    <ActiveFilterChips
                        chips={buildItemFilterChips(
                            filters,
                            categoryList,
                            applyFilters,
                            { skipCategory: true },
                        )}
                        onResetAll={handleReset}
                    />

                    <div className="no-scrollbar flex flex-wrap gap-2">
                        <button
                            type="button"
                            aria-pressed={!filters.category_id}
                            onClick={() =>
                                applyFilters({ category_id: undefined })
                            }
                            className={`min-h-10 rounded-md border px-3.5 text-sm font-medium transition-colors focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none ${
                                !filters.category_id
                                    ? 'border-primary bg-primary text-primary-foreground'
                                    : 'border-border bg-card text-foreground hover:bg-muted'
                            }`}
                        >
                            All
                        </button>
                        {categoryList.map((cat) => {
                            const active =
                                String(filters.category_id) === String(cat.id);

                            return (
                                <button
                                    key={cat.id}
                                    type="button"
                                    aria-pressed={active}
                                    onClick={() =>
                                        applyFilters({
                                            category_id: active
                                                ? undefined
                                                : String(cat.id),
                                        })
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
                        items={items.data}
                        cartMap={cartMap}
                        onAdd={addToCart}
                        onDecrement={decrementItem}
                        onResetFilters={handleReset}
                        readOnly={!checkoutAllowed}
                    />

                    {items.meta.last_page > 1 && (
                        <div className="flex items-center justify-between border-t border-border pt-4">
                            <p className="font-mono text-xs text-muted-foreground tabular-nums">
                                Page {items.meta.current_page} of{' '}
                                {items.meta.last_page}
                            </p>
                            <div className="flex gap-2">
                                <Button
                                    type="button"
                                    variant="outline"
                                    size="sm"
                                    disabled={items.meta.current_page <= 1}
                                    onClick={() =>
                                        handlePageChange(
                                            items.meta.current_page - 1,
                                        )
                                    }
                                >
                                    Previous
                                </Button>
                                <Button
                                    type="button"
                                    variant="outline"
                                    size="sm"
                                    disabled={
                                        items.meta.current_page >=
                                        items.meta.last_page
                                    }
                                    onClick={() =>
                                        handlePageChange(
                                            items.meta.current_page + 1,
                                        )
                                    }
                                >
                                    Next
                                </Button>
                            </div>
                        </div>
                    )}
                </section>

                {checkoutAllowed && (
                    <aside className="lg:col-span-4">
                        <PublicCartPanel
                            cart={cart}
                            subtotal={subtotal}
                            tax={tax}
                            grandTotal={grandTotal}
                            taxSettings={taxSettings}
                            paymentAvailability={paymentAvailability}
                            requireOnlinePayment={requireOnlinePayment}
                            requireStorePin={requireStorePin}
                            storePin={storePin}
                            onStorePinChange={setStorePin}
                            showOrderType
                            orderType={orderType}
                            onOrderTypeChange={setOrderType}
                            tableNumber={tableNumber}
                            onTableNumberChange={setTableNumber}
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
                )}
            </main>

            <footer className="border-t border-border bg-background py-6">
                <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 text-xs text-muted-foreground sm:px-6">
                    <span>{storeName}</span>
                    <Link
                        href={isAuthenticated ? dashboard() : login()}
                        className="inline-flex min-h-9 items-center font-medium transition-colors hover:text-foreground"
                    >
                        {isAuthenticated ? 'Open Dashboard' : 'Staff Login'}
                    </Link>
                </div>
            </footer>
        </div>
    );
}
