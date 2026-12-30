import { useCallback, useEffect, useRef, useState } from 'react';
import type { AppliedCoupon } from '@/types';

interface CouponCartEntry {
    id: number;
    quantity: number;
}

function readXsrfToken(): string {
    if (typeof document === 'undefined') {
        return '';
    }

    const match = document.cookie.match(/(?:^|;\s*)XSRF-TOKEN=([^;]+)/);

    if (!match?.[1]) {
        return '';
    }

    try {
        return decodeURIComponent(match[1]);
    } catch {
        return '';
    }
}

export function useCouponPreview(
    channel: 'cashier' | 'online_ordering',
    cart: CouponCartEntry[],
    enabled: boolean,
) {
    const [codeInput, setCodeInput] = useState('');
    const [appliedCoupon, setAppliedCoupon] = useState<AppliedCoupon | null>(
        null,
    );
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const lastValidatedKeyRef = useRef<string | null>(null);

    const cartKey = cart
        .map((entry) => `${entry.id}:${entry.quantity}`)
        .join(',');
    const effectiveCoupon = enabled && cart.length > 0 ? appliedCoupon : null;
    const appliedCode = effectiveCoupon?.code ?? null;

    const applyCoupon = useCallback(
        async (rawCode?: string) => {
            const candidate = typeof rawCode === 'string' ? rawCode : codeInput;
            const code = candidate.trim().toUpperCase();

            if (!enabled || !code || cart.length === 0) {
                return;
            }

            setLoading(true);
            setError(null);

            try {
                const response = await fetch('/discounts/preview', {
                    method: 'POST',
                    credentials: 'same-origin',
                    headers: {
                        Accept: 'application/json',
                        'Content-Type': 'application/json',
                        'X-XSRF-TOKEN': readXsrfToken(),
                    },
                    body: JSON.stringify({
                        code,
                        channel,
                        cart: cart.map(({ id, quantity }) => ({
                            id,
                            quantity,
                        })),
                    }),
                });

                if (response.status === 419) {
                    lastValidatedKeyRef.current = null;
                    setAppliedCoupon(null);
                    setError(
                        'Session expired. Refresh the page and try again.',
                    );

                    return;
                }

                const data =
                    (await response.json()) as Partial<AppliedCoupon> & {
                        message?: string;
                    };

                if (!response.ok || !data.valid) {
                    lastValidatedKeyRef.current = null;
                    setAppliedCoupon(null);
                    setError(data.message ?? 'Coupon code is not valid.');

                    return;
                }

                const resolvedCode = data.code ?? code;
                lastValidatedKeyRef.current = `${resolvedCode}|${cartKey}`;
                setCodeInput(resolvedCode);
                setAppliedCoupon(data as AppliedCoupon);
                setError(null);
            } catch {
                lastValidatedKeyRef.current = null;
                setAppliedCoupon(null);
                setError('Could not validate coupon. Please try again.');
            } finally {
                setLoading(false);
            }
        },
        [cart, cartKey, channel, codeInput, enabled],
    );

    const removeCoupon = useCallback(() => {
        lastValidatedKeyRef.current = null;
        setCodeInput('');
        setAppliedCoupon(null);
        setError(null);
    }, []);

    useEffect(() => {
        if (!enabled || !appliedCode || !cartKey) {
            return;
        }

        const validationKey = `${appliedCode}|${cartKey}`;

        if (lastValidatedKeyRef.current === validationKey) {
            return;
        }

        const controller = new AbortController();
        const items = cartKey.split(',').map((pair) => {
            const [id, quantity] = pair.split(':');

            return { id: Number(id), quantity: Number(quantity) };
        });

        fetch('/discounts/preview', {
            method: 'POST',
            credentials: 'same-origin',
            headers: {
                Accept: 'application/json',
                'Content-Type': 'application/json',
                'X-XSRF-TOKEN': readXsrfToken(),
            },
            body: JSON.stringify({
                code: appliedCode,
                channel,
                cart: items,
            }),
            signal: controller.signal,
        })
            .then(async (response) => {
                if (response.status === 419) {
                    lastValidatedKeyRef.current = null;
                    setAppliedCoupon(null);
                    setError(
                        'Session expired. Refresh the page and try again.',
                    );

                    return;
                }

                const data =
                    (await response.json()) as Partial<AppliedCoupon> & {
                        message?: string;
                    };

                if (!response.ok || !data.valid) {
                    lastValidatedKeyRef.current = null;
                    setAppliedCoupon(null);
                    setError(
                        data.message ??
                            'Coupon no longer applies to this order.',
                    );

                    return;
                }

                lastValidatedKeyRef.current = `${data.code ?? appliedCode}|${cartKey}`;
                setAppliedCoupon(data as AppliedCoupon);
                setError(null);
            })
            .catch((err: unknown) => {
                if (err instanceof DOMException && err.name === 'AbortError') {
                    return;
                }
            });

        return () => controller.abort();
    }, [appliedCode, cartKey, channel, enabled]);

    return {
        codeInput,
        setCodeInput,
        appliedCoupon: effectiveCoupon,
        loading,
        error,
        applyCoupon,
        removeCoupon,
    };
}
