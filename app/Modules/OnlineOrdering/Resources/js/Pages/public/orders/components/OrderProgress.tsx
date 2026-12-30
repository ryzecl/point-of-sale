import { Check } from 'lucide-react';
import { cn } from '@/lib/utils';
import type { OrderStatus } from '../types';
import { statusLabels } from './OrderStatusBadge';

export default function OrderProgress({
    status,
    kitchen,
}: {
    status: OrderStatus;
    kitchen: boolean;
}) {
    if (status === 'cancel' || status === 'expire') {
        return (
            <p className="rounded-[20px] border border-[var(--sq-critical)] bg-[var(--sq-canvas)] p-4 text-sm leading-6 text-[var(--sq-critical)]">
                Pesanan ini telah{' '}
                {status === 'cancel' ? 'dibatalkan' : 'kedaluwarsa'}. Hubungi
                staf toko jika Anda sudah melakukan pembayaran.
            </p>
        );
    }

    const steps: OrderStatus[] = ['pending', 'settlement'];

    if (kitchen || status === 'cooked') {
        steps.push('cooked');
    }

    steps.push('served');
    const current = steps.indexOf(status);

    return (
        <ol aria-label="Progres pesanan" className="isolate flex pt-2">
            {steps.map((step, index) => (
                <li
                    key={step}
                    aria-current={index === current ? 'step' : undefined}
                    className="relative min-w-0 flex-1 text-center"
                >
                    {index > 0 && (
                        <span
                            className={cn(
                                'absolute top-3.5 right-1/2 h-px w-full',
                                index <= current
                                    ? 'bg-[var(--sq-ink)]'
                                    : 'bg-[var(--sq-hairline)]',
                            )}
                            aria-hidden="true"
                        />
                    )}
                    <span
                        aria-hidden="true"
                        className={cn(
                            'relative z-10 mx-auto flex size-7 items-center justify-center rounded-full border font-public-mono text-xs font-medium',
                            index <= current
                                ? 'border-[var(--sq-ink)] bg-[var(--sq-ink)] text-[var(--sq-canvas)]'
                                : 'border-[var(--sq-control-border)] bg-[var(--sq-canvas)] text-[var(--sq-ink-muted)]',
                        )}
                    >
                        {index < current ? (
                            <Check className="size-3.5" />
                        ) : (
                            index + 1
                        )}
                    </span>
                    <span
                        className={cn(
                            'mt-2 block px-0.5 text-xs text-balance',
                            index === current
                                ? 'font-medium text-[var(--sq-ink)]'
                                : 'text-[var(--sq-ink-muted)]',
                        )}
                    >
                        {step === 'pending' ? 'Diterima' : statusLabels[step]}
                    </span>
                </li>
            ))}
        </ol>
    );
}
