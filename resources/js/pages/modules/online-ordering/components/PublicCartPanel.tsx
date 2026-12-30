import { QrCode, ShoppingBag } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import type { CartItem } from '@/hooks/use-cart';
import { formatCurrency } from '@/lib/format-utils';
import type { PaymentAvailability, TaxOrderSettings } from '@/types';

interface PublicCartPanelProps {
    cart: CartItem[];
    subtotal: number;
    tax: number;
    grandTotal: number;
    taxSettings: TaxOrderSettings;
    paymentAvailability: PaymentAvailability;
    requireOnlinePayment?: boolean;
    requireStorePin?: boolean;
    storePin?: string;
    onStorePinChange?: (value: string) => void;
    showOrderType?: boolean;
    orderType?: 'takeaway' | 'dine_in';
    onOrderTypeChange?: (type: 'takeaway' | 'dine_in') => void;
    tableNumber?: string;
    onTableNumberChange?: (value: string) => void;
    customerName: string;
    onCustomerNameChange: (value: string) => void;
    note: string;
    onNoteChange: (value: string) => void;
    paymentMethod: 'cash' | 'transfer';
    onPaymentMethodChange: (method: 'cash' | 'transfer') => void;
    submitting: boolean;
    onSubmit: () => void;
}

export function PublicCartPanel({
    cart,
    subtotal,
    tax,
    grandTotal,
    taxSettings,
    paymentAvailability,
    requireOnlinePayment = false,
    requireStorePin = false,
    storePin = '',
    onStorePinChange,
    showOrderType = false,
    orderType = 'takeaway',
    onOrderTypeChange,
    tableNumber = '',
    onTableNumberChange,
    customerName,
    onCustomerNameChange,
    note,
    onNoteChange,
    paymentMethod,
    onPaymentMethodChange,
    submitting,
    onSubmit,
}: PublicCartPanelProps) {
    const canPayCash =
        paymentAvailability.cash_enabled && !requireOnlinePayment;
    const canPayOnline = paymentAvailability.non_cash_enabled;

    const tableMissing =
        showOrderType &&
        orderType === 'dine_in' &&
        (tableNumber.trim() === '' || Number(tableNumber) < 1);
    const pinMissing = requireStorePin && storePin.trim().length !== 4;

    return (
        <div
            id="public-cart-panel"
            className="space-y-4 rounded-xl border border-border bg-card p-5 lg:sticky lg:top-20"
        >
            <div className="flex items-center gap-2 border-b border-border pb-3">
                <ShoppingBag className="size-5" aria-hidden="true" />
                <h2 className="font-heading text-base font-semibold">
                    Your Order
                </h2>
            </div>

            {cart.length === 0 ? (
                <p className="py-4 text-sm text-muted-foreground">
                    Select menu items to start your order.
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
                                        {formatCurrency(Number(entry.price))}
                                    </p>
                                </div>
                                <span className="shrink-0 font-mono font-semibold tabular-nums">
                                    {formatCurrency(
                                        Number(entry.price) * entry.quantity,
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
                            <span>{formatCurrency(grandTotal)}</span>
                        </div>
                    </div>

                    <div className="space-y-3 border-t border-border pt-3">
                        {showOrderType && onOrderTypeChange && (
                            <div className="space-y-2">
                                <Label>Order Type</Label>
                                <div className="grid grid-cols-2 gap-2">
                                    <button
                                        type="button"
                                        aria-pressed={orderType === 'takeaway'}
                                        onClick={() =>
                                            onOrderTypeChange('takeaway')
                                        }
                                        className={`min-h-11 rounded-md border px-2 text-xs font-medium transition-colors focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none ${
                                            orderType === 'takeaway'
                                                ? 'border-primary bg-primary text-primary-foreground'
                                                : 'border-border bg-background text-foreground hover:bg-muted'
                                        }`}
                                    >
                                        Takeaway
                                    </button>
                                    <button
                                        type="button"
                                        aria-pressed={orderType === 'dine_in'}
                                        onClick={() =>
                                            onOrderTypeChange('dine_in')
                                        }
                                        className={`min-h-11 rounded-md border px-2 text-xs font-medium transition-colors focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none ${
                                            orderType === 'dine_in'
                                                ? 'border-primary bg-primary text-primary-foreground'
                                                : 'border-border bg-background text-foreground hover:bg-muted'
                                        }`}
                                    >
                                        Dine-in
                                    </button>
                                </div>
                            </div>
                        )}

                        {showOrderType &&
                            orderType === 'dine_in' &&
                            onTableNumberChange && (
                                <div className="space-y-1.5">
                                    <Label
                                        htmlFor="public-table-number"
                                        required
                                    >
                                        Table Number
                                    </Label>
                                    <Input
                                        id="public-table-number"
                                        type="number"
                                        min={1}
                                        max={999}
                                        value={tableNumber}
                                        onChange={(e) =>
                                            onTableNumberChange(e.target.value)
                                        }
                                        placeholder="e.g. 5"
                                        className="h-11 font-mono text-base tabular-nums md:text-sm"
                                    />
                                </div>
                            )}

                        <div className="space-y-1.5">
                            <Label htmlFor="public-customer-name" required>
                                Your Name
                            </Label>
                            <Input
                                id="public-customer-name"
                                value={customerName}
                                onChange={(e) =>
                                    onCustomerNameChange(e.target.value)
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
                                onChange={(e) => onNoteChange(e.target.value)}
                                placeholder="Less ice, no spice..."
                                className="min-h-20 text-base md:text-sm"
                            />
                        </div>

                        <div className="grid grid-cols-2 gap-2">
                            {canPayOnline && (
                                <button
                                    type="button"
                                    aria-pressed={paymentMethod === 'transfer'}
                                    onClick={() =>
                                        onPaymentMethodChange('transfer')
                                    }
                                    className={`flex min-h-11 items-center justify-center gap-1.5 rounded-md border px-2 text-xs font-medium transition-colors focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none ${
                                        paymentMethod === 'transfer'
                                            ? 'border-primary bg-primary text-primary-foreground'
                                            : 'border-border bg-background text-foreground hover:bg-muted'
                                    }`}
                                >
                                    <QrCode
                                        className="size-3.5"
                                        aria-hidden="true"
                                    />
                                    Pay Online
                                </button>
                            )}
                            {canPayCash && (
                                <button
                                    type="button"
                                    aria-pressed={paymentMethod === 'cash'}
                                    onClick={() =>
                                        onPaymentMethodChange('cash')
                                    }
                                    className={`flex min-h-11 items-center justify-center rounded-md border px-2 text-xs font-medium transition-colors focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none ${
                                        paymentMethod === 'cash'
                                            ? 'border-primary bg-primary text-primary-foreground'
                                            : 'border-border bg-background text-foreground hover:bg-muted'
                                    }`}
                                >
                                    Pay at Cashier
                                </button>
                            )}
                        </div>

                        {requireStorePin && onStorePinChange && (
                            <div className="space-y-1.5">
                                <Label htmlFor="public-store-pin" required>
                                    Today&apos;s 4-Digit Store PIN
                                </Label>
                                <Input
                                    id="public-store-pin"
                                    inputMode="numeric"
                                    maxLength={4}
                                    value={storePin}
                                    onChange={(e) =>
                                        onStorePinChange(
                                            e.target.value.replace(/\D/g, ''),
                                        )
                                    }
                                    placeholder="e.g. 4829"
                                    className="h-11 font-mono text-base tracking-[0.25em] tabular-nums md:text-sm"
                                />
                                <p className="text-xs text-muted-foreground">
                                    Ask staff or check the board at the counter.
                                </p>
                            </div>
                        )}

                        {requireOnlinePayment && (
                            <p className="text-xs text-muted-foreground">
                                Online payment is required for storefront
                                orders.
                            </p>
                        )}

                        <Button
                            type="button"
                            disabled={
                                submitting ||
                                customerName.trim() === '' ||
                                tableMissing ||
                                pinMissing
                            }
                            onClick={onSubmit}
                            className="min-h-11 w-full bg-emerald-700 font-semibold text-white hover:bg-emerald-800 dark:bg-emerald-700 dark:hover:bg-emerald-600"
                        >
                            {submitting ? 'Submitting Order…' : 'Submit Order'}
                        </Button>
                    </div>
                </>
            )}
        </div>
    );
}
