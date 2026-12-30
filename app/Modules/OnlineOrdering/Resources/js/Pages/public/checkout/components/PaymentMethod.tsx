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
                    ? 'Bayar dengan QRIS'
                    : 'Bayar online',
            icon: QrCode,
            enabled: availability.non_cash_enabled,
        },
        {
            key: 'cash',
            label: 'Bayar di kasir',
            icon: Banknote,
            enabled: availability.cash_enabled && !requireOnline,
        },
    ] as const;

    return (
        <fieldset className="space-y-3 rounded-[24px] border border-[var(--sq-hairline)] bg-[var(--sq-canvas)] p-5 sm:p-6 lg:rounded-[32px]">
            <legend className="float-left mb-3 w-full text-lg font-medium tracking-[-0.01em] text-[var(--sq-ink)]">
                Metode pembayaran
            </legend>
            {options
                .filter((option) => option.enabled)
                .map(({ key, label, icon: Icon }) => (
                    <label
                        key={key}
                        className="flex min-h-12 cursor-pointer items-center gap-3 rounded-[16px] border border-[var(--sq-control-border)] bg-[var(--sq-canvas)] px-4 text-sm font-medium text-[var(--sq-ink)] transition-colors has-checked:border-[var(--sq-blue)] has-checked:bg-[var(--sq-cream)]"
                    >
                        <input
                            type="radio"
                            className="size-4 accent-[var(--sq-blue)]"
                            name="payment"
                            checked={value === key}
                            onChange={() => onChange(key)}
                        />
                        <Icon className="size-4 shrink-0" aria-hidden="true" />
                        <span>{label}</span>
                    </label>
                ))}
            {!options.some((option) => option.enabled) && (
                <p
                    role="alert"
                    className="rounded-[16px] border border-[var(--sq-critical)] bg-[var(--sq-canvas)] p-3.5 text-sm text-[var(--sq-critical)]"
                >
                    Pembayaran sedang tidak tersedia. Silakan minta bantuan staf
                    di toko.
                </p>
            )}
        </fieldset>
    );
}
