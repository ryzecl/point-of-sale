import { Link } from '@inertiajs/react';
import { ShoppingBag, X } from 'lucide-react';
import type { CartItem } from '@/hooks/use-cart';
import { formatCurrency } from '@/lib/format-utils';

interface CartSummaryProps {
    cart: CartItem[];
    subtotal: number;
    checkoutUrl: string;
    onRemove: (id: number) => void;
}

export function CartSummary({
    cart,
    subtotal,
    checkoutUrl,
    onRemove,
}: CartSummaryProps) {
    return (
        <aside
            aria-labelledby="cart-heading"
            className="sq-card-composite space-y-5 p-6 lg:sticky lg:top-24"
        >
            <h2
                id="cart-heading"
                className="flex items-center gap-2 text-lg font-medium tracking-[-0.01em] text-[var(--sq-ink)]"
            >
                <ShoppingBag className="size-5" aria-hidden="true" />
                <span>Pesananmu</span>
            </h2>
            {cart.length === 0 ? (
                <p className="text-sm leading-6 text-[var(--sq-ink-muted)]">
                    Pilih menu untuk mulai menyusun pesanan.
                </p>
            ) : (
                <>
                    <ul className="divide-y divide-[var(--sq-hairline)] border-y border-[var(--sq-hairline)]">
                        {cart.map((item) => (
                            <li
                                key={item.id}
                                className="flex min-w-0 items-center gap-2 py-2"
                            >
                                <span className="font-public-mono text-xs text-[var(--sq-ink-muted)] tabular-nums">
                                    {item.quantity}x
                                </span>
                                <span className="min-w-0 flex-1 text-sm [overflow-wrap:anywhere] text-[var(--sq-ink)]">
                                    {item.name}
                                </span>
                                <span className="shrink-0 font-public-mono text-xs font-medium text-[var(--sq-ink)] tabular-nums">
                                    {formatCurrency(
                                        Number(item.price) * item.quantity,
                                    )}
                                </span>
                                <button
                                    type="button"
                                    onClick={() => onRemove(item.id)}
                                    aria-label={`Hapus ${item.name} dari pesanan`}
                                    className="inline-flex size-11 shrink-0 items-center justify-center rounded-full text-[var(--sq-ink-muted)] transition-colors hover:bg-[var(--sq-cream)] hover:text-[var(--sq-critical)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--sq-blue)] motion-reduce:transition-none"
                                >
                                    <X className="size-4" aria-hidden="true" />
                                </button>
                            </li>
                        ))}
                    </ul>
                    <div className="flex items-baseline justify-between gap-3 text-sm">
                        <span className="text-[var(--sq-ink-muted)]">
                            Subtotal
                        </span>
                        <strong className="font-public-mono text-base font-medium text-[var(--sq-ink)] tabular-nums">
                            {formatCurrency(subtotal)}
                        </strong>
                    </div>
                    <Link href={checkoutUrl} className="sq-btn-primary w-full">
                        Lanjut ke Checkout
                    </Link>
                </>
            )}
        </aside>
    );
}

export function MobileCartBar({
    cartCount,
    subtotal,
    checkoutUrl,
}: {
    cartCount: number;
    subtotal: number;
    checkoutUrl: string;
}) {
    if (cartCount <= 0) {
        return null;
    }

    return (
        <div
            className="fixed inset-x-0 bottom-0 z-30 border-t border-[var(--sq-hairline)] bg-[var(--sq-canvas)] px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] lg:hidden"
            role="region"
            aria-label="Ringkasan keranjang"
        >
            <div className="mx-auto flex max-w-[1200px] items-center justify-between gap-3">
                <div className="min-w-0">
                    <p className="text-xs text-[var(--sq-ink-muted)]">
                        {cartCount} item dipilih
                    </p>
                    <p className="truncate font-public-mono text-base font-medium text-[var(--sq-ink)] tabular-nums">
                        {formatCurrency(subtotal)}
                    </p>
                </div>
                <Link href={checkoutUrl} className="sq-btn-primary shrink-0">
                    <span>Checkout</span>
                </Link>
            </div>
        </div>
    );
}
