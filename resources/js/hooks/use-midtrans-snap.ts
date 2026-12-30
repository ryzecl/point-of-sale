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
    clientKey: string;
    snapUrl: string;
}

export function useMidtransSnap({
    clientKey,
    snapUrl,
}: UseMidtransSnapOptions) {
    const [isLoaded, setIsLoaded] = useState(() => {
        return typeof window !== 'undefined' && !!window.snap;
    });

    useEffect(() => {
        if (typeof window === 'undefined' || window.snap) {
            return;
        }

        const scriptId = 'midtrans-snap-script';
        let script = document.getElementById(
            scriptId,
        ) as HTMLScriptElement | null;

        if (!script) {
            script = document.createElement('script');
            script.id = scriptId;
            script.src = snapUrl;
            script.setAttribute('data-client-key', clientKey);
            script.async = true;
            document.head.appendChild(script);
        }

        const targetScript = script;
        const onScriptLoad = () => setIsLoaded(true);
        const onScriptError = () =>
            console.error('Failed to load Midtrans Snap.js');

        targetScript.addEventListener('load', onScriptLoad);
        targetScript.addEventListener('error', onScriptError);

        return () => {
            targetScript.removeEventListener('load', onScriptLoad);
            targetScript.removeEventListener('error', onScriptError);
        };
    }, [clientKey, snapUrl]);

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

    return { isLoaded, pay };
}
