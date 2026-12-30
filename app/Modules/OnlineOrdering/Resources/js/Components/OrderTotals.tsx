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
        <dl className="space-y-2 border-t border-border pt-4 text-sm tabular-nums">
            <div className="flex justify-between">
                <dt>Subtotal</dt>
                <dd>{formatCurrency(subtotal)}</dd>
            </div>
            {discount > 0 && (
                <div className="flex justify-between font-medium text-emerald-700 dark:text-emerald-400">
                    <dt>Discount{couponCode ? ` (${couponCode})` : ''}</dt>
                    <dd>-{formatCurrency(discount)}</dd>
                </div>
            )}
            {(tax > 0 || taxLabel) && (
                <div className="flex justify-between">
                    <dt>{taxLabel || 'Tax'}</dt>
                    <dd>{formatCurrency(tax)}</dd>
                </div>
            )}
            <div className="flex justify-between pt-2 text-lg font-semibold">
                <dt>Total</dt>
                <dd>{formatCurrency(grandTotal)}</dd>
            </div>
        </dl>
    );
}
