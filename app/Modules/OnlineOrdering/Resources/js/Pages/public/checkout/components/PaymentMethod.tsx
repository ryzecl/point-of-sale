import { Banknote, QrCode } from 'lucide-react';
import type { PaymentAvailability } from '@/types';

interface Props {
    availability: PaymentAvailability;
    requireOnline: boolean;
    value: 'cash' | 'transfer';
    onChange: (value: 'cash' | 'transfer') => void;
}

export default function PaymentMethod({
    availability,
    requireOnline,
    value,
    onChange,
}: Props) {
    const options = [
        {
            key: 'transfer',
            label:
                availability.active_provider === 'manual_qris'
                    ? 'Pay with QRIS'
                    : 'Pay online',
            icon: QrCode,
            enabled: availability.non_cash_enabled,
        },
        {
            key: 'cash',
            label: 'Pay at the cashier',
            icon: Banknote,
            enabled: availability.cash_enabled && !requireOnline,
        },
    ] as const;

    return (
        <fieldset className="space-y-2 border-t border-border pt-4">
            <legend className="float-left mb-3 w-full font-semibold">
                Payment method
            </legend>
            {options
                .filter((option) => option.enabled)
                .map(({ key, label, icon: Icon }) => (
                    <label
                        key={key}
                        className="flex min-h-12 cursor-pointer items-center gap-3 rounded-lg border border-border px-3 text-sm has-checked:border-primary has-checked:bg-muted/40"
                    >
                        <input
                            type="radio"
                            className="size-4 accent-primary"
                            name="payment"
                            checked={value === key}
                            onChange={() => onChange(key)}
                        />
                        <Icon className="size-4" aria-hidden="true" />
                        {label}
                    </label>
                ))}
            {!options.some((option) => option.enabled) && (
                <p role="alert">
                    Payment is unavailable. Please ask staff for help.
                </p>
            )}
        </fieldset>
    );
}
