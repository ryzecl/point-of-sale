import QRCode from 'qrcode';
import { useEffect, useState } from 'react';
import { Skeleton } from '@/components/ui/skeleton';

interface PrintableTableQrCardProps {
    tableNumber: number;
    storeName: string;
    storeAddress?: string;
    qrDataUrl?: string;
}

export function PrintableTableQrCard({
    tableNumber,
    storeName,
    storeAddress,
    qrDataUrl,
}: PrintableTableQrCardProps) {
    return (
        <div className="flex break-inside-avoid flex-col items-center rounded-2xl border-2 border-zinc-900 bg-white p-6 text-center text-zinc-950">
            <p className="font-heading text-sm font-bold tracking-tight text-zinc-950">
                {storeName}
            </p>
            {storeAddress && (
                <p className="mt-0.5 line-clamp-1 text-xs text-zinc-600">
                    {storeAddress}
                </p>
            )}

            <div className="mt-4 rounded-lg bg-zinc-950 px-4 py-1.5 font-mono text-sm font-bold tracking-wider text-white uppercase tabular-nums">
                TABLE {tableNumber}
            </div>

            <div className="mt-5 flex size-52 items-center justify-center rounded-xl border border-zinc-200 bg-white p-2">
                {qrDataUrl ? (
                    <img
                        src={qrDataUrl}
                        alt={`QR code for table ${tableNumber}`}
                        className="h-full w-full object-contain"
                    />
                ) : (
                    <Skeleton className="h-full w-full rounded-lg bg-zinc-200" />
                )}
            </div>

            <p className="mt-5 text-sm font-semibold text-zinc-950">
                Scan QR untuk pesan dari meja Anda
            </p>
            <p className="mt-1 text-xs text-zinc-600">
                Arahkan kamera ponsel ke kode di atas
            </p>
        </div>
    );
}

export function useQrDataUrls(urls: string[]): Record<string, string> {
    const [qrMap, setQrMap] = useState<Record<string, string>>({});
    const urlsKey = urls.join('|');

    useEffect(() => {
        if (!urlsKey) {
            return;
        }

        const uniqueUrls = Array.from(new Set(urlsKey.split('|')));
        let cancelled = false;

        const generate = async () => {
            const entries: Array<[string, string]> = [];

            for (const url of uniqueUrls) {
                try {
                    const dataUrl = await QRCode.toDataURL(url, {
                        width: 512,
                        margin: 2,
                        errorCorrectionLevel: 'M',
                        color: {
                            dark: '#09090b',
                            light: '#ffffff',
                        },
                    });
                    entries.push([url, dataUrl]);
                } catch {
                    // Skip invalid URLs without crashing the list.
                }
            }

            if (cancelled || entries.length === 0) {
                return;
            }

            setQrMap((prev) => {
                const next = { ...prev };

                for (const [url, dataUrl] of entries) {
                    next[url] = dataUrl;
                }

                return next;
            });
        };

        void generate();

        return () => {
            cancelled = true;
        };
    }, [urlsKey]);

    return qrMap;
}

export async function downloadTableQrCardPng({
    tableNumber,
    storeName,
    storeAddress,
    qrDataUrl,
}: {
    tableNumber: number;
    storeName: string;
    storeAddress?: string;
    qrDataUrl: string;
}): Promise<void> {
    const canvas = document.createElement('canvas');
    canvas.width = 800;
    canvas.height = 1060;
    const ctx = canvas.getContext('2d');

    if (!ctx) {
        return;
    }

    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    ctx.strokeStyle = '#09090b';
    ctx.lineWidth = 10;
    ctx.strokeRect(36, 36, canvas.width - 72, canvas.height - 72);

    ctx.textAlign = 'center';
    ctx.fillStyle = '#09090b';
    ctx.font = '700 40px system-ui, -apple-system, sans-serif';
    ctx.fillText(storeName, canvas.width / 2, 130, 660);

    if (storeAddress) {
        ctx.fillStyle = '#52525b';
        ctx.font = '400 24px system-ui, -apple-system, sans-serif';
        ctx.fillText(storeAddress, canvas.width / 2, 174, 660);
    }

    const badgeWidth = 280;
    const badgeHeight = 68;
    const badgeX = (canvas.width - badgeWidth) / 2;
    const badgeY = storeAddress ? 216 : 190;
    ctx.fillStyle = '#09090b';
    ctx.fillRect(badgeX, badgeY, badgeWidth, badgeHeight);

    ctx.fillStyle = '#ffffff';
    ctx.font = '700 32px ui-monospace, SFMono-Regular, monospace';
    ctx.fillText(`TABLE ${tableNumber}`, canvas.width / 2, badgeY + 46);

    const qrImage = await new Promise<HTMLImageElement>((resolve, reject) => {
        const img = new Image();
        img.onload = () => resolve(img);
        img.onerror = reject;
        img.src = qrDataUrl;
    });

    const qrSize = 480;
    const qrX = (canvas.width - qrSize) / 2;
    const qrY = badgeY + badgeHeight + 56;
    ctx.strokeStyle = '#e4e4e7';
    ctx.lineWidth = 3;
    ctx.strokeRect(qrX - 18, qrY - 18, qrSize + 36, qrSize + 36);
    ctx.drawImage(qrImage, qrX, qrY, qrSize, qrSize);

    ctx.fillStyle = '#09090b';
    ctx.font = '600 32px system-ui, -apple-system, sans-serif';
    ctx.fillText(
        'Scan QR untuk pesan dari meja Anda',
        canvas.width / 2,
        qrY + qrSize + 92,
        660,
    );

    ctx.fillStyle = '#52525b';
    ctx.font = '400 22px system-ui, -apple-system, sans-serif';
    ctx.fillText(
        'Arahkan kamera ponsel ke kode di atas',
        canvas.width / 2,
        qrY + qrSize + 134,
        660,
    );

    const link = document.createElement('a');
    link.download = `table-${tableNumber}-qr.png`;
    link.href = canvas.toDataURL('image/png');
    link.click();
}
