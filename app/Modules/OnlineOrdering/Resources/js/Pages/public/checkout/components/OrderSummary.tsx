import { X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import type { CartItem } from '@/hooks/use-cart';
import { formatCurrency } from '@/lib/format-utils';
import type { TaxOrderSettings } from '@/types';
import OrderTotals from '../../../../Components/OrderTotals';

type Props = {
    cart: CartItem[];
    taxSettings: TaxOrderSettings;
    removeItem: (id: number) => void;
};

export default function OrderSummary({ cart, taxSettings, removeItem }: Props) {
    const subtotal = cart.reduce(
        (sum, item) => sum + item.quantity * item.price,
        0,
    );
    const tax = subtotal * taxSettings.tax_rate_decimal;

    return (
        <section className="space-y-4">
            <h2 className="text-lg font-semibold">Your order</h2>
            <ul className="divide-y divide-border">
                {cart.map((item) => (
                    <li key={item.id} className="flex items-center gap-2 py-2">
                        <div className="min-w-0 flex-1">
                            <p className="text-sm font-medium wrap-anywhere">
                                {item.name}
                            </p>
                            <p className="text-xs text-muted-foreground tabular-nums">
                                {item.quantity} × {formatCurrency(item.price)}
                            </p>
                            {item.quantity > item.stock && (
                                <p className="text-sm text-destructive">
                                    {item.stock > 0
                                        ? 'Only ' +
                                          item.stock +
                                          ' left. Edit the quantity in the menu.'
                                        : 'Unavailable. Remove this item to continue.'}
                                </p>
                            )}
                        </div>
                        <span className="font-mono text-sm tabular-nums">
                            {formatCurrency(item.price * item.quantity)}
                        </span>
                        <Button
                            variant="ghost"
                            type="button"
                            size="icon"
                            className="size-11"
                            aria-label={'Remove ' + item.name}
                            onClick={() => removeItem(item.id)}
                        >
                            <X aria-hidden="true" />
                        </Button>
                    </li>
                ))}
            </ul>
            <OrderTotals
                subtotal={subtotal}
                tax={tax}
                grandTotal={subtotal + tax}
                taxLabel={
                    taxSettings.tax_enabled
                        ? `${taxSettings.tax_label} (${taxSettings.tax_rate}%)`
                        : undefined
                }
            />
        </section>
    );
}
