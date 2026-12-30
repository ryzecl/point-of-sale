import { useCallback, useEffect, useState } from 'react';

declare global {
    interface Window {
        snap: {
            pay: (
                token: string,
                options: {
                    onSuccess?: (result: any) => void;
                    onPending?: (result: any) => void;
                    onError?: (result: any) => void;
                    onClose?: () => void;
                },
            ) => void;
        };
    }
}

interface UseMidtransSnapOptions {
    clientKey?: string;
    snapUrl?: string;
    enabled?: boolean;
}

export function useMidtransSnap({
    clientKey = '',
    snapUrl = '',
    enabled = true,
}: UseMidtransSnapOptions) {
    const [loaded, setLoaded] = useState(() => {
        const script =
            typeof document !== 'undefined' &&
            document.getElementById('midtrans-snap-script');

        return script && window.snap
            ? {
                  url: script.getAttribute('src'),
                  key: script.getAttribute('data-client-key'),
              }
            : null;
    });
    const [failedUrl, setFailedUrl] = useState<string | null>(null);
    const isLoaded =
        enabled && loaded?.url === snapUrl && loaded.key === clientKey;
    const loadFailed = !clientKey || !snapUrl || failedUrl === snapUrl;

    useEffect(() => {
        if (
            typeof window === 'undefined' ||
            !enabled ||
            !clientKey ||
            !snapUrl
        ) {
            return;
        }

        const scriptId = 'midtrans-snap-script';
        const existing = document.getElementById(
            scriptId,
        ) as HTMLScriptElement | null;

        if (existing) {
            const sameSource = existing.getAttribute('src') === snapUrl;
            const sameKey =
                existing.getAttribute('data-client-key') === clientKey;

            if (sameSource && sameKey && window.snap) {
                return;
            }

            if (!sameSource || !sameKey) {
                existing.remove();
            }
        }

        const script = existing?.isConnected
            ? existing
            : document.createElement('script');
        const onScriptLoad = () => {
            setLoaded({ url: snapUrl, key: clientKey });
            setFailedUrl(null);
        };
        const onScriptError = () => {
            script.remove();
            setFailedUrl(snapUrl);
        };

        script.addEventListener('load', onScriptLoad);
        script.addEventListener('error', onScriptError);

        if (!script.isConnected) {
            script.id = scriptId;
            script.src = snapUrl;
            script.setAttribute('data-client-key', clientKey);
            script.async = true;
            document.head.appendChild(script);
        }

        return () => {
            script.removeEventListener('load', onScriptLoad);
            script.removeEventListener('error', onScriptError);
        };
    }, [clientKey, snapUrl, enabled]);

    const pay = useCallback(
        (
            token: string,
            callbacks: {
                onSuccess?: (result: any) => void;
                onPending?: (result: any) => void;
                onError?: (result: any) => void;
                onClose?: () => void;
            },
        ) => {
            if (typeof window !== 'undefined' && window.snap && isLoaded) {
                window.snap.pay(token, callbacks);
            } else {
                console.error('Snap.js is not ready yet.');
            }
        },
        [isLoaded],
    );

    return { isLoaded, loadFailed, pay };
}
