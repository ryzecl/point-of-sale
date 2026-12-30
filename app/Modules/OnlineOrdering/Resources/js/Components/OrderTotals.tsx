import { formatCurrency } from '@/lib/format-utils';

interface Props {
    subtotal: number;
    tax: number;
    grandTotal: number;
    taxLabel?: string;
}

export default function OrderTotals({
    subtotal,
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
