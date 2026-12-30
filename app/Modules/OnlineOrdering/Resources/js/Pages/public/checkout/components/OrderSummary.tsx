import { X } from 'lucide-react';
import type { CartItem } from '@/hooks/use-cart';
import { formatCurrency } from '@/lib/format-utils';
import type { TaxOrderSettings } from '@/types';
import OrderTotals from '../../../../Components/OrderTotals';

type Props = {
    cart: CartItem[];
    taxSettings: TaxOrderSettings;
    discount?: number;
    couponCode?: string | null;
    removeItem: (id: number) => void;
};

export default function OrderSummary({
    cart,
    taxSettings,
    discount = 0,
    couponCode = null,
    removeItem,
}: Props) {
    const subtotal = cart.reduce(
        (sum, item) => sum + item.quantity * item.price,
        0,
    );
    const taxableSubtotal = Math.max(0, subtotal - discount);
    const tax =
        Math.round(taxableSubtotal * taxSettings.tax_rate_decimal * 100) / 100;
    const grandTotal = Math.round((taxableSubtotal + tax) * 100) / 100;

    return (
        <section className="space-y-4">
            <h2 className="text-lg font-medium tracking-[-0.01em] text-[var(--sq-ink)]">
                Ringkasan pesanan
            </h2>
            <ul className="divide-y divide-[var(--sq-hairline)]">
                {cart.map((item) => (
                    <li
                        key={item.id}
                        className="flex items-center gap-2 py-2.5"
                    >
                        <div className="min-w-0 flex-1">
                            <p className="text-sm font-medium wrap-anywhere text-[var(--sq-ink)]">
                                {item.name}
                            </p>
                            <p className="font-public-mono text-xs text-[var(--sq-ink-muted)] tabular-nums">
                                {item.quantity} x {formatCurrency(item.price)}
                            </p>
                            {item.quantity > item.stock && (
                                <p className="mt-1 text-xs font-medium text-[var(--sq-critical)]">
                                    {item.stock > 0
                                        ? 'Tersisa ' +
                                          item.stock +
                                          '. Kurangi jumlah di halaman menu.'
                                        : 'Tidak tersedia. Hapus item ini untuk melanjutkan.'}
                                </p>
                            )}
                        </div>
                        <span className="shrink-0 font-public-mono text-sm font-medium text-[var(--sq-ink)] tabular-nums">
                            {formatCurrency(item.price * item.quantity)}
                        </span>
                        <button
                            type="button"
                            aria-label={'Hapus ' + item.name}
                            onClick={() => removeItem(item.id)}
                            className="inline-flex size-11 shrink-0 items-center justify-center rounded-full text-[var(--sq-ink-muted)] transition-colors hover:bg-[var(--sq-canvas)] hover:text-[var(--sq-critical)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--sq-blue)] motion-reduce:transition-none"
                        >
                            <X className="size-4" aria-hidden="true" />
                        </button>
                    </li>
                ))}
            </ul>
            <OrderTotals
                subtotal={subtotal}
                discount={discount}
                couponCode={couponCode}
                tax={tax}
                grandTotal={grandTotal}
                taxLabel={
                    taxSettings.tax_enabled
                        ? `${taxSettings.tax_label} (${taxSettings.tax_rate}%)`
                        : undefined
                }
            />
        </section>
    );
}
