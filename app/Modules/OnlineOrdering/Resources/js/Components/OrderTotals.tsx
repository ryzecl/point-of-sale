import { formatCurrency } from '@/lib/format-utils';

interface Props {
    subtotal: number;
    discount?: number;
    couponCode?: string | null;
    tax: number;
    grandTotal: number;
    taxLabel?: string;
}

export default function OrderTotals({
    subtotal,
    discount = 0,
    couponCode = null,
    tax,
    grandTotal,
    taxLabel,
}: Props) {
    return (
        <dl className="space-y-2 border-t border-[var(--sq-hairline)] pt-4 text-sm tabular-nums">
            <div className="flex justify-between gap-2 text-[var(--sq-ink-muted)]">
                <dt>Subtotal</dt>
                <dd className="font-public-mono">{formatCurrency(subtotal)}</dd>
            </div>
            {discount > 0 && (
                <div className="flex justify-between gap-2 font-medium text-[var(--sq-green)]">
                    <dt>Diskon{couponCode ? ` (${couponCode})` : ''}</dt>
                    <dd className="font-public-mono">
                        -{formatCurrency(discount)}
                    </dd>
                </div>
            )}
            {(tax > 0 || taxLabel) && (
                <div className="flex justify-between gap-2 text-[var(--sq-ink-muted)]">
                    <dt>{taxLabel || 'Pajak'}</dt>
                    <dd className="font-public-mono">{formatCurrency(tax)}</dd>
                </div>
            )}
            <div className="flex justify-between gap-2 border-t border-[var(--sq-hairline)] pt-3 text-lg font-medium text-[var(--sq-ink)]">
                <dt>Total</dt>
                <dd className="font-public-mono">
                    {formatCurrency(grandTotal)}
                </dd>
            </div>
        </dl>
    );
}
