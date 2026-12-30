import { Minus, Plus, RotateCcw, ShoppingCart } from 'lucide-react';
import { CouponCodeBox } from '@/components/coupon-code-box';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
    Card,
    CardContent,
    CardDescription,
    CardFooter,
    CardHeader,
    CardTitle,
} from '@/components/ui/card';
import type { CartItem } from '@/hooks/use-cart';
import { formatCurrency } from '@/lib/format-utils';
import type {
    AppliedCoupon,
    CheckoutData,
    Item,
    PaymentAvailability,
    PaymentClientConfig,
    TaxOrderSettings,
} from '@/types';
import CheckoutDialog from './CheckoutDialog';

interface CouponControl {
    codeInput: string;
    setCodeInput: (value: string) => void;
    appliedCoupon: AppliedCoupon | null;
    loading: boolean;
    error: string | null;
    applyCoupon: () => void;
    removeCoupon: () => void;
}

interface CartSidebarProps {
    cart: CartItem[];
    subtotal: number;
    discount: number;
    tax: number;
    grandTotal: number;
    taxSettings: TaxOrderSettings;
    paymentConfig: PaymentClientConfig;
    paymentAvailability: PaymentAvailability;
    discountsEnabled: boolean;
    coupon: CouponControl;
    isCheckoutOpen: boolean;
    setIsCheckoutOpen: (open: boolean) => void;
    onAddToCart: (item: Item) => void;
    onDecrementItem: (productId: number) => void;
    onResetCart: () => void;
    onOrderSubmit: (data: CheckoutData) => void;
}

export default function CartSidebar({
    cart,
    subtotal,
    discount,
    tax,
    grandTotal,
    taxSettings,
    paymentConfig,
    paymentAvailability,
    discountsEnabled,
    coupon,
    isCheckoutOpen,
    setIsCheckoutOpen,
    onAddToCart,
    onDecrementItem,
    onResetCart,
    onOrderSubmit,
}: CartSidebarProps) {
    return (
        <div className="mt-4 w-full self-start lg:sticky lg:top-6 lg:mt-0 lg:block lg:w-[400px]">
            <div className="lg:sticky lg:top-20 lg:h-[calc(100vh-120px)]">
                <Card className="flex h-full flex-col overflow-hidden rounded-2xl border border-border bg-card shadow-lg">
                    <CardHeader className="flex flex-row items-center justify-between border-b border-border bg-muted/30 p-5">
                        <div className="flex items-center gap-3">
                            <div className="rounded-lg border border-border bg-background p-2">
                                <ShoppingCart
                                    className="h-5 w-5 text-foreground"
                                    aria-hidden="true"
                                />
                            </div>
                            <div>
                                <CardTitle className="text-lg font-semibold">
                                    Order Summary
                                </CardTitle>
                                <CardDescription className="text-xs tabular-nums">
                                    {cart.length} items selected
                                </CardDescription>
                            </div>
                        </div>
                        {cart.length > 0 && (
                            <Button
                                type="button"
                                variant="ghost"
                                size="icon"
                                onClick={onResetCart}
                                aria-label="Clear cart"
                                className="h-10 w-10 text-destructive hover:bg-destructive/10 hover:text-destructive sm:h-8 sm:w-8"
                            >
                                <RotateCcw
                                    className="h-4 w-4"
                                    aria-hidden="true"
                                />
                            </Button>
                        )}
                    </CardHeader>

                    <CardContent className="no-scrollbar flex flex-1 flex-col overflow-y-auto p-5">
                        {cart.length === 0 ? (
                            <div className="flex h-full flex-col items-center justify-center py-8 text-center">
                                <div className="mb-3 rounded-full border border-border bg-muted p-5">
                                    <ShoppingCart
                                        className="h-10 w-10 text-muted-foreground"
                                        aria-hidden="true"
                                    />
                                </div>
                                <h3 className="text-base font-semibold text-foreground">
                                    Cart is empty
                                </h3>
                                <p className="mt-1 max-w-[220px] text-sm text-muted-foreground">
                                    Select products from the catalog to build an
                                    order.
                                </p>
                            </div>
                        ) : (
                            <div className="flex flex-col gap-3">
                                {cart.map((cartItem) => (
                                    <div
                                        key={cartItem.id}
                                        className="flex flex-col gap-2.5 rounded-xl border border-border bg-background p-3 transition-colors hover:bg-muted/30"
                                    >
                                        <div className="flex items-start justify-between gap-2">
                                            <div className="min-w-0 flex-1">
                                                <h4 className="line-clamp-2 text-sm leading-tight font-semibold capitalize">
                                                    {cartItem.name}
                                                </h4>
                                                <span className="mt-0.5 block text-xs text-muted-foreground tabular-nums">
                                                    @{' '}
                                                    {formatCurrency(
                                                        Number(cartItem.price),
                                                    )}
                                                </span>
                                            </div>
                                            <div className="shrink-0 text-right text-sm font-bold whitespace-nowrap text-foreground tabular-nums">
                                                {formatCurrency(
                                                    Number(cartItem.price) *
                                                        cartItem.quantity,
                                                )}
                                            </div>
                                        </div>

                                        <div className="flex items-center justify-between border-t border-border pt-2">
                                            <span className="text-xs font-medium text-muted-foreground">
                                                Quantity
                                            </span>
                                            <div className="flex flex-row items-center gap-1 rounded-md bg-muted p-1">
                                                <button
                                                    type="button"
                                                    onClick={() =>
                                                        onDecrementItem(
                                                            cartItem.id,
                                                        )
                                                    }
                                                    aria-label={`Decrease quantity of ${cartItem.name}`}
                                                    className="flex h-10 w-10 items-center justify-center rounded-sm bg-background text-foreground transition-colors hover:bg-destructive/10 hover:text-destructive focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none sm:h-8 sm:w-8"
                                                >
                                                    <Minus
                                                        className="h-3.5 w-3.5"
                                                        aria-hidden="true"
                                                    />
                                                </button>

                                                <span className="flex w-7 items-center justify-center text-xs font-bold tabular-nums">
                                                    {cartItem.quantity}
                                                </span>

                                                <button
                                                    type="button"
                                                    onClick={() =>
                                                        onAddToCart(cartItem)
                                                    }
                                                    disabled={
                                                        cartItem.quantity >=
                                                        cartItem.stock
                                                    }
                                                    aria-label={`Increase quantity of ${cartItem.name}`}
                                                    className="flex h-10 w-10 items-center justify-center rounded-sm bg-background text-foreground transition-colors hover:bg-primary/10 hover:text-primary focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none disabled:cursor-not-allowed disabled:opacity-40 sm:h-8 sm:w-8"
                                                >
                                                    <Plus
                                                        className="h-3.5 w-3.5"
                                                        aria-hidden="true"
                                                    />
                                                </button>
                                            </div>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        )}
                    </CardContent>

                    <CardFooter className="flex flex-col gap-4 border-t border-border bg-muted/30 p-5">
                        {discountsEnabled && cart.length > 0 && (
                            <div className="w-full">
                                <CouponCodeBox
                                    codeInput={coupon.codeInput}
                                    onCodeChange={coupon.setCodeInput}
                                    appliedCoupon={coupon.appliedCoupon}
                                    loading={coupon.loading}
                                    error={coupon.error}
                                    onApply={coupon.applyCoupon}
                                    onRemove={coupon.removeCoupon}
                                />
                            </div>
                        )}
                        <div className="flex w-full flex-col gap-2.5">
                            <div className="flex justify-between text-sm font-medium">
                                <span className="text-muted-foreground">
                                    Subtotal
                                </span>
                                <span className="tabular-nums">
                                    {formatCurrency(subtotal)}
                                </span>
                            </div>
                            {discount > 0 && (
                                <div className="flex justify-between text-sm font-medium text-emerald-700 dark:text-emerald-400">
                                    <span>
                                        Discount
                                        {coupon.appliedCoupon?.code
                                            ? ` (${coupon.appliedCoupon.code})`
                                            : ''}
                                    </span>
                                    <span className="tabular-nums">
                                        -{formatCurrency(discount)}
                                    </span>
                                </div>
                            )}
                            {taxSettings.tax_enabled && (
                                <div className="flex justify-between text-sm font-medium">
                                    <span className="flex items-center gap-2 text-muted-foreground">
                                        {taxSettings.tax_label} (
                                        {taxSettings.tax_rate}%)
                                        <Badge
                                            variant="secondary"
                                            className="h-4 px-1 text-[10px]"
                                        >
                                            Tax
                                        </Badge>
                                    </span>
                                    <span className="tabular-nums">
                                        {formatCurrency(tax)}
                                    </span>
                                </div>
                            )}
                            <div className="border-t border-dashed border-border pt-3">
                                <div className="flex items-center justify-between rounded-lg border border-border bg-background p-3.5">
                                    <span className="text-base font-bold">
                                        Grand Total
                                    </span>
                                    <span className="text-xl font-bold text-primary tabular-nums">
                                        {formatCurrency(grandTotal)}
                                    </span>
                                </div>
                            </div>
                        </div>

                        <CheckoutDialog
                            open={isCheckoutOpen}
                            setOpen={setIsCheckoutOpen}
                            cartLength={cart.length}
                            totalAmount={grandTotal}
                            discount={discount}
                            couponCode={coupon.appliedCoupon?.code ?? null}
                            taxSettings={taxSettings}
                            paymentConfig={paymentConfig}
                            paymentAvailability={paymentAvailability}
                            onOrderSubmit={onOrderSubmit}
                        />
                    </CardFooter>
                </Card>
            </div>
        </div>
    );
}
