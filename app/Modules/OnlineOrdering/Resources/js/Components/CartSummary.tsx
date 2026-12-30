import { Link } from '@inertiajs/react';
import { ShoppingBag, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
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
            className="space-y-4 rounded-xl border border-border bg-card p-5 lg:sticky lg:top-20"
        >
            <h2
                id="cart-heading"
                className="flex items-center gap-2 font-heading text-base font-semibold"
            >
                <ShoppingBag className="size-5" aria-hidden="true" />
                Your Order
            </h2>
            {cart.length === 0 ? (
                <p className="text-sm text-muted-foreground">
                    Add items from the menu to start your order.
                </p>
            ) : (
                <>
                    <ul className="divide-y divide-border border-y border-border">
                        {cart.map((item) => (
                            <li
                                key={item.id}
                                className="flex min-w-0 items-center gap-2 py-1"
                            >
                                <span className="font-mono text-xs tabular-nums">
                                    {item.quantity}&times;
                                </span>
                                <span className="min-w-0 flex-1 text-sm [overflow-wrap:anywhere]">
                                    {item.name}
                                </span>
                                <span className="shrink-0 font-mono text-xs tabular-nums">
                                    {formatCurrency(
                                        Number(item.price) * item.quantity,
                                    )}
                                </span>
                                <Button
                                    type="button"
                                    variant="ghost"
                                    size="icon"
                                    className="size-11 shrink-0"
                                    onClick={() => onRemove(item.id)}
                                    aria-label={`Remove ${item.name} from your order`}
                                >
                                    <X className="size-4" aria-hidden="true" />
                                </Button>
                            </li>
                        ))}
                    </ul>
                    <div className="flex items-baseline justify-between gap-3 text-sm">
                        <span>Subtotal</span>
                        <strong className="font-mono tabular-nums">
                            {formatCurrency(subtotal)}
                        </strong>
                    </div>
                    <Button asChild className="min-h-11 w-full">
                        <Link href={checkoutUrl}>Review Checkout</Link>
                    </Button>
                </>
            )}
        </aside>
    );
}
