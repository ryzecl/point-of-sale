import { Loader2, TicketPercent, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { formatCurrency } from '@/lib/format-utils';
import type { AppliedCoupon } from '@/types';

interface CouponCodeBoxProps {
    codeInput: string;
    onCodeChange: (value: string) => void;
    appliedCoupon: AppliedCoupon | null;
    loading: boolean;
    error: string | null;
    onApply: () => void;
    onRemove: () => void;
    disabled?: boolean;
}

export function CouponCodeBox({
    codeInput,
    onCodeChange,
    appliedCoupon,
    loading,
    error,
    onApply,
    onRemove,
    disabled = false,
}: CouponCodeBoxProps) {
    if (appliedCoupon) {
        return (
            <div className="flex items-center justify-between gap-2 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-emerald-800 dark:border-emerald-800/60 dark:bg-emerald-950/50 dark:text-emerald-300">
                <div className="flex min-w-0 items-center gap-2">
                    <TicketPercent
                        className="size-4 shrink-0"
                        aria-hidden="true"
                    />
                    <div className="min-w-0">
                        <p className="truncate font-mono text-xs font-semibold">
                            {appliedCoupon.code}
                        </p>
                        <p className="truncate text-[11px] opacity-90">
                            {appliedCoupon.name}
                        </p>
                    </div>
                </div>
                <div className="flex shrink-0 items-center gap-1.5">
                    <span className="font-mono text-xs font-bold tabular-nums">
                        -{formatCurrency(appliedCoupon.discountAmount)}
                    </span>
                    <button
                        type="button"
                        onClick={onRemove}
                        disabled={disabled}
                        aria-label="Remove coupon"
                        className="flex size-7 items-center justify-center rounded-md transition-colors hover:bg-emerald-200/70 focus-visible:ring-2 focus-visible:ring-emerald-600 focus-visible:outline-none disabled:opacity-50 dark:hover:bg-emerald-900/70"
                    >
                        <X className="size-3.5" aria-hidden="true" />
                    </button>
                </div>
            </div>
        );
    }

    return (
        <div className="space-y-1.5">
            <div className="flex items-center gap-2">
                <div className="relative flex-1">
                    <TicketPercent
                        className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground"
                        aria-hidden="true"
                    />
                    <Input
                        type="text"
                        value={codeInput}
                        disabled={disabled || loading}
                        onChange={(event) =>
                            onCodeChange(event.target.value.toUpperCase())
                        }
                        onKeyDown={(event) => {
                            if (event.key === 'Enter') {
                                event.preventDefault();
                                onApply();
                            }
                        }}
                        placeholder="Coupon code"
                        aria-label="Coupon code"
                        autoCapitalize="characters"
                        autoComplete="off"
                        maxLength={64}
                        className="h-10 pl-8 font-mono text-base uppercase md:text-sm"
                    />
                </div>
                <Button
                    type="button"
                    variant="outline"
                    disabled={disabled || loading || codeInput.trim() === ''}
                    onClick={() => onApply()}
                    className="h-10 min-w-20 shrink-0"
                >
                    {loading ? (
                        <Loader2
                            className="size-4 animate-spin"
                            aria-hidden="true"
                        />
                    ) : (
                        'Apply'
                    )}
                </Button>
            </div>
            {error && (
                <p role="alert" className="text-xs text-destructive">
                    {error}
                </p>
            )}
        </div>
    );
}
