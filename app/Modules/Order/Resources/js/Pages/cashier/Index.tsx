import { Head, router, usePage } from '@inertiajs/react';
import { QrCode, Search, X } from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { toast } from 'sonner';
import { ActiveFilterChips } from '@/components/active-filter-chips';
import {
    buildItemFilterChips,
    ItemFiltersBar,
} from '@/components/item-filters-bar';
import { Button } from '@/components/ui/button';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { useCart } from '@/hooks/use-cart';
import { useCouponPreview } from '@/hooks/use-coupon-preview';
import { useFilter } from '@/hooks/use-filter';
import { useMidtransSnap } from '@/hooks/use-midtrans-snap';
import { formatCurrency } from '@/lib/format-utils';
import type {
    Category,
    CheckoutData,
    Item,
    OrderSuccessData,
    PaymentAvailability,
    PaymentClientConfig,
    PublicAppSettings,
    TaxOrderSettings,
} from '@/types';
import CartSidebar from './components/CartSidebar';
import ProductGrid from './components/ProductGrid';
import SuccessDialog from './components/SuccessDialog';

interface IndexProps {
    items: {
        data: Item[];
        links: any;
        meta: {
            current_page: number;
            last_page: number;
            from: number;
            to: number;
            total: number;
            per_page: number;
        };
    };
    categories: { data: Category[] };
    filters?: {
        search?: string;
        category_id?: string;
        min_price?: string;
        max_price?: string;
        stock_status?: string;
        perPage?: string;
    };
    paymentConfig: PaymentClientConfig;
    paymentAvailability: PaymentAvailability;
    taxSettings: TaxOrderSettings;
}

export default function Index({
    items,
    categories,
    filters = {},
    paymentConfig,
    paymentAvailability,
    taxSettings,
}: IndexProps) {
    const { search, setSearch, handleReset, applyFilters } = useFilter({
        routeName: '/cashier',
        initialFilters: filters,
    });

    const { flash, appSettings } = usePage<{
        flash?: { orderSuccess?: OrderSuccessData };
        appSettings?: PublicAppSettings;
    }>().props;
    const discountsEnabled = Boolean(appSettings?.modules?.discounts);

    const {
        cart,
        addToCart,
        decrementItem,
        resetCart: rawResetCart,
        subtotal,
    } = useCart(taxSettings.tax_rate_decimal);

    const coupon = useCouponPreview('cashier', cart, discountsEnabled);
    const { removeCoupon } = coupon;
    const discount = coupon.appliedCoupon?.discountAmount ?? 0;
    const taxableSubtotal = Math.max(0, subtotal - discount);
    const tax =
        Math.round(taxableSubtotal * taxSettings.tax_rate_decimal * 100) / 100;
    const grandTotal = Math.round((taxableSubtotal + tax) * 100) / 100;

    const resetCart = useCallback(() => {
        rawResetCart();
        removeCoupon();
    }, [rawResetCart, removeCoupon]);

    const [isCheckoutOpen, setIsCheckoutOpen] = useState(false);
    const [successData, setSuccessData] = useState<OrderSuccessData | null>(
        null,
    );
    const [isSuccessOpen, setIsSuccessOpen] = useState(false);
    const [qrisOrderData, setQrisOrderData] = useState<OrderSuccessData | null>(
        null,
    );

    const isMidtransActive =
        paymentAvailability.non_cash_enabled &&
        paymentConfig.flow === 'snap_popup';

    const { pay: snapPay, isLoaded: isSnapLoaded } = useMidtransSnap({
        clientKey: paymentConfig.clientKey,
        snapUrl: paymentConfig.snapUrl,
        enabled: isMidtransActive,
    });

    const orderSuccess = flash?.orderSuccess;
    const processedOrderRef = useRef<string | null>(null);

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

            // Brief delay lets Radix clear the checkout dialog focus trap before Snap opens.
            setTimeout(() => {
                setIsCheckoutOpen(false);

                snapPay(snapToken, {
                    onSuccess: () => {
                        setSuccessData(orderSuccess);
                        setIsSuccessOpen(true);
                        resetCart();
                    },
                    onPending: () => {
                        toast.info(
                            'Payment is still pending. Check status on the Orders page.',
                        );
                        resetCart();
                    },
                    onError: () => {
                        toast.error('Payment failed. Please try again.');
                    },
                });
            }, 100);
        } else if (
            flow === 'redirect_url' &&
            orderSuccess.paymentCheckout?.checkoutUrl
        ) {
            processedOrderRef.current = orderSuccess.orderCode;

            setTimeout(() => {
                setIsCheckoutOpen(false);
                resetCart();
                window.open(
                    orderSuccess.paymentCheckout!.checkoutUrl!,
                    '_blank',
                    'noopener,noreferrer',
                );
                toast.info(
                    `Order #${orderSuccess.orderCode} created. Complete payment in the opened tab.`,
                );
            }, 0);
        } else if (flow === 'qr_display') {
            processedOrderRef.current = orderSuccess.orderCode;

            setTimeout(() => {
                setIsCheckoutOpen(false);
                setQrisOrderData(orderSuccess);
                resetCart();
            }, 0);
        } else {
            processedOrderRef.current = orderSuccess.orderCode;

            setTimeout(() => {
                setSuccessData(orderSuccess);
                setIsSuccessOpen(true);
                resetCart();
                setIsCheckoutOpen(false);
            }, 0);
        }
    }, [orderSuccess, snapPay, isSnapLoaded, resetCart]);

    const handleSuccessClose = () => {
        setIsSuccessOpen(false);
        setSuccessData(null);
    };

    const handlePageChange = (page: number) => {
        router.get(
            '/cashier',
            { ...filters, page },
            { preserveState: true, replace: true, preserveScroll: true },
        );
    };

    const handleCompleteOrder = (data: CheckoutData) => {
        router.post(
            '/cashier',
            {
                ...data,
                couponCode: coupon.appliedCoupon?.code ?? null,
                cart: cart.map((item) => ({
                    id: item.id,
                    quantity: item.quantity,
                })),
            },
            {
                onError: (errors) => {
                    toast.error('Error', {
                        description:
                            errors.message ||
                            errors.couponCode ||
                            errors.paymentAmount ||
                            errors.paymentMethod ||
                            errors.tableNumber ||
                            'Failed to process order.',
                    });
                },
                preserveScroll: true,
            },
        );
    };

    return (
        <div className="flex min-h-[calc(100vh-64px)] flex-col bg-muted/20 p-4 lg:h-[calc(100vh-64px)] lg:flex-row lg:gap-8 lg:overflow-hidden lg:p-8">
            <Head title="Cashier (POS)" />

            {successData && (
                <SuccessDialog
                    open={isSuccessOpen}
                    onClose={handleSuccessClose}
                    data={successData}
                />
            )}

            <Dialog
                open={qrisOrderData !== null}
                onOpenChange={(open) => {
                    if (!open) {
                        setQrisOrderData(null);
                    }
                }}
            >
                <DialogContent className="sm:max-w-md">
                    <DialogHeader>
                        <DialogTitle className="flex items-center gap-2">
                            <QrCode className="size-5" aria-hidden="true" />
                            {paymentConfig.label} Payment
                        </DialogTitle>
                        <DialogDescription>
                            Order{' '}
                            <span className="font-mono font-semibold text-foreground">
                                #{qrisOrderData?.orderCode}
                            </span>{' '}
                            is awaiting payment confirmation on the Orders page.
                        </DialogDescription>
                    </DialogHeader>

                    {qrisOrderData && (
                        <div className="space-y-4">
                            <div className="flex items-center justify-between rounded-lg border border-border bg-muted/40 p-3">
                                <span className="text-sm text-zinc-600 dark:text-zinc-300">
                                    Total to Pay
                                </span>
                                <span className="font-mono text-lg font-bold text-foreground tabular-nums">
                                    {formatCurrency(qrisOrderData.grandTotal)}
                                </span>
                            </div>

                            {qrisOrderData.paymentCheckout?.qrImageUrl ? (
                                <div className="flex justify-center rounded-lg border border-border bg-white p-4">
                                    <img
                                        src={
                                            qrisOrderData.paymentCheckout
                                                .qrImageUrl
                                        }
                                        alt="Store QRIS payment code"
                                        className="max-h-64 w-auto object-contain"
                                    />
                                </div>
                            ) : (
                                <div className="rounded-lg border border-dashed border-border p-6 text-center text-sm text-muted-foreground">
                                    No QRIS image uploaded yet. Ask Super Admin
                                    to upload one in App Settings.
                                </div>
                            )}

                            {qrisOrderData.paymentCheckout?.instructions && (
                                <p className="text-sm leading-6 text-muted-foreground">
                                    {qrisOrderData.paymentCheckout.instructions}
                                </p>
                            )}
                        </div>
                    )}

                    <DialogFooter className="gap-2 sm:justify-end">
                        <Button
                            type="button"
                            onClick={() => setQrisOrderData(null)}
                            className="min-h-11"
                        >
                            Done
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>

            <div className="flex min-h-0 flex-1 flex-col gap-3">
                <div className="flex shrink-0 flex-col gap-4 md:flex-row md:items-center md:justify-between">
                    <div>
                        <h1 className="text-3xl font-bold tracking-tight">
                            Product Catalog
                        </h1>
                        <p className="mt-1 text-muted-foreground">
                            Select products to add to the order
                        </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                        <div className="relative w-full max-w-[260px]">
                            <Search
                                className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-muted-foreground"
                                aria-hidden="true"
                            />
                            <Input
                                placeholder="Search product name…"
                                value={search}
                                onChange={(e) => setSearch(e.target.value)}
                                className="h-9 pr-9 pl-9 text-base md:text-sm"
                            />
                            {search && (
                                <button
                                    onClick={handleReset}
                                    className="absolute top-1/2 right-2.5 -translate-y-1/2 rounded-sm p-0.5 text-muted-foreground transition-colors hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
                                    type="button"
                                    aria-label="Clear search"
                                >
                                    <X
                                        className="h-3.5 w-3.5"
                                        aria-hidden="true"
                                    />
                                </button>
                            )}
                        </div>

                        <ItemFiltersBar
                            categories={categories.data}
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
                        categories.data,
                        applyFilters,
                        { skipCategory: true },
                    )}
                    onResetAll={handleReset}
                />

                <div className="no-scrollbar flex items-center gap-2 overflow-x-auto">
                    <Button
                        variant={!filters.category_id ? 'default' : 'outline'}
                        size="sm"
                        className="rounded-full px-6"
                        onClick={() => applyFilters({ category_id: undefined })}
                    >
                        All
                    </Button>

                    {categories.data.map((cat) => (
                        <Button
                            key={cat.id}
                            variant={
                                filters.category_id == String(cat.id)
                                    ? 'default'
                                    : 'outline'
                            }
                            size="sm"
                            className="rounded-full px-6 whitespace-nowrap"
                            onClick={() =>
                                applyFilters({ category_id: String(cat.id) })
                            }
                        >
                            {cat.cat_name}
                        </Button>
                    ))}
                </div>

                <ProductGrid
                    products={items?.data ?? []}
                    meta={items.meta}
                    onAddToCart={addToCart}
                    onPageChange={handlePageChange}
                />
            </div>

            <CartSidebar
                cart={cart}
                subtotal={subtotal}
                discount={discount}
                tax={tax}
                grandTotal={grandTotal}
                taxSettings={taxSettings}
                paymentConfig={paymentConfig}
                paymentAvailability={paymentAvailability}
                discountsEnabled={discountsEnabled}
                coupon={coupon}
                isCheckoutOpen={isCheckoutOpen}
                setIsCheckoutOpen={setIsCheckoutOpen}
                onAddToCart={addToCart}
                onDecrementItem={decrementItem}
                onResetCart={resetCart}
                onOrderSubmit={handleCompleteOrder}
            />
        </div>
    );
}

Index.layout = {
    breadcrumbs: [{ title: 'Cashier (POS)', href: '/cashier' }],
};
