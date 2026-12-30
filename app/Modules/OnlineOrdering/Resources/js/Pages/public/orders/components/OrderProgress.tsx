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
            <p className="text-sm text-muted-foreground">
                This order has{' '}
                {status === 'cancel' ? 'been cancelled' : 'expired'}. Please
                contact staff if you already paid.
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
        <ol aria-label="Order progress" className="isolate flex pt-2">
            {steps.map((step, index) => (
                <li
                    key={step}
                    aria-current={index === current ? 'step' : undefined}
                    className="relative min-w-0 flex-1 text-center"
                >
                    {index > 0 && (
                        <span
                            className={cn(
                                'absolute top-3 right-1/2 h-px w-full',
                                index <= current ? 'bg-primary' : 'bg-border',
                            )}
                            aria-hidden="true"
                        />
                    )}
                    <span
                        aria-hidden="true"
                        className={cn(
                            'relative z-10 mx-auto flex size-6 items-center justify-center rounded-full border text-xs font-medium',
                            index <= current
                                ? 'border-primary bg-primary text-primary-foreground'
                                : 'border-border bg-background text-muted-foreground',
                        )}
                    >
                        {index < current ? (
                            <Check className="size-4" />
                        ) : (
                            index + 1
                        )}
                    </span>
                    <span
                        className={cn(
                            'mt-2 block px-0.5 text-xs text-balance',
                            index === current
                                ? 'font-semibold'
                                : 'text-muted-foreground',
                        )}
                    >
                        {step === 'pending' ? 'Received' : statusLabels[step]}
                    </span>
                </li>
            ))}
        </ol>
    );
}
