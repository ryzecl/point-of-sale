import { Download, Printer } from 'lucide-react';
import { useRef } from 'react';
import { useReactToPrint } from 'react-to-print';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from '@/components/ui/dialog';
import {
    downloadTableQrCardPng,
    PrintableTableQrCard,
} from './TableQrCard';

interface TableQrCardDialogProps {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    tableNumber: number;
    publicUrl: string;
    storeName: string;
    storeAddress?: string;
    qrDataUrl?: string;
}

export function TableQrCardDialog({
    open,
    onOpenChange,
    tableNumber,
    publicUrl,
    storeName,
    storeAddress,
    qrDataUrl,
}: TableQrCardDialogProps) {
    const printRef = useRef<HTMLDivElement>(null);

    const handlePrint = useReactToPrint({
        contentRef: printRef,
        documentTitle: `Table-${tableNumber}-QR`,
    });

    const handleDownload = async () => {
        if (!qrDataUrl) {
            toast.error('QR code is still generating. Try again in a moment.');

            return;
        }

        try {
            await downloadTableQrCardPng({
                tableNumber,
                storeName,
                storeAddress,
                qrDataUrl,
            });
            toast.success(`Table ${tableNumber} QR card downloaded.`);
        } catch {
            toast.error('Failed to download QR card PNG.');
        }
    };

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="sm:max-w-md">
                <DialogHeader>
                    <DialogTitle>Table {tableNumber} QR Card</DialogTitle>
                    <DialogDescription className="truncate font-mono text-xs">
                        {publicUrl}
                    </DialogDescription>
                </DialogHeader>

                <div ref={printRef} className="p-2">
                    <PrintableTableQrCard
                        tableNumber={tableNumber}
                        storeName={storeName}
                        storeAddress={storeAddress}
                        qrDataUrl={qrDataUrl}
                    />
                </div>

                <DialogFooter className="flex-col gap-2 sm:flex-row">
                    <Button
                        type="button"
                        variant="outline"
                        disabled={!qrDataUrl}
                        onClick={handleDownload}
                        className="min-h-11 gap-2 sm:flex-1"
                    >
                        <Download className="size-4" aria-hidden="true" />
                        Download PNG
                    </Button>
                    <Button
                        type="button"
                        disabled={!qrDataUrl}
                        onClick={() => handlePrint()}
                        className="min-h-11 gap-2 sm:flex-1"
                    >
                        <Printer className="size-4" aria-hidden="true" />
                        Print Card
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
}
