import { Banknote, CreditCard, QrCode } from 'lucide-react';
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
    DialogTrigger,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { formatCurrency } from '@/lib/format-utils';
import type {
    CheckoutData,
    PaymentAvailability,
    PaymentClientConfig,
    TaxOrderSettings,
} from '@/types';

interface CheckoutDialogProps {
    open: boolean;
    setOpen: (open: boolean) => void;
    cartLength: number;
    totalAmount: number;
    discount?: number;
    couponCode?: string | null;
    taxSettings: TaxOrderSettings;
    paymentConfig: PaymentClientConfig;
    paymentAvailability: PaymentAvailability;
    onOrderSubmit: (data: CheckoutData) => void;
}

export default function CheckoutDialog({
    open,
    setOpen,
    cartLength,
    totalAmount,
    discount = 0,
    couponCode = null,
    taxSettings,
    paymentConfig,
    paymentAvailability,
    onOrderSubmit,
}: CheckoutDialogProps) {
    const defaultMethod = paymentAvailability.cash_enabled
        ? 'cash'
        : 'transfer';
    const [customerName, setCustomerName] = useState('');
    const [paymentMethod, setPaymentMethod] = useState(defaultMethod);
    const [paymentAmount, setPaymentAmount] = useState<number | ''>('');
    const [tableNumber, setTableNumber] = useState<number | ''>('');
    const [note, setNote] = useState('');

    const changeAmount =
        typeof paymentAmount === 'number' && paymentAmount >= totalAmount
            ? paymentAmount - totalAmount
            : 0;

    const handleProcess = () => {
        const finalPaymentAmount =
            paymentMethod === 'transfer'
                ? totalAmount
                : paymentAmount === ''
                  ? 0
                  : paymentAmount;

        onOrderSubmit({
            customerName,
            paymentMethod,
            paymentAmount: finalPaymentAmount,
            tableNumber: tableNumber === '' ? null : tableNumber,
            note,
        });
    };

    const isTableInvalid =
        taxSettings.require_table_number &&
        (tableNumber === '' || tableNumber < 1);

    const isSubmitDisabled =
        customerName.trim() === '' ||
        isTableInvalid ||
        (paymentMethod === 'cash' &&
            totalAmount > 0 &&
            (paymentAmount === '' || paymentAmount < totalAmount));

    return (
        <Dialog
            open={open}
            onOpenChange={(nextOpen) => {
                setOpen(nextOpen);

                if (!nextOpen) {
                    setCustomerName('');
                    setPaymentAmount('');
                    setTableNumber('');
                    setNote('');
                    setPaymentMethod(defaultMethod);
                }
            }}
        >
            <DialogTrigger asChild>
                <Button
                    className="h-12 w-full gap-2 rounded-lg text-base font-semibold transition-colors"
                    disabled={cartLength === 0}
                >
                    <CreditCard className="h-5 w-5" aria-hidden="true" />
                    Process Payment ({cartLength})
                </Button>
            </DialogTrigger>

            <DialogContent className="max-h-[95vh] overflow-y-auto overscroll-contain sm:max-w-md md:max-w-xl">
                <DialogHeader>
                    <DialogTitle className="text-2xl">
                        Payment Details
                    </DialogTitle>
                    <DialogDescription>
                        Complete the details below to place your order.
                    </DialogDescription>
                </DialogHeader>

                <div className="flex items-center justify-between rounded-lg border border-border bg-muted/40 p-4">
                    <div className="flex flex-col">
                        <span className="text-sm font-medium text-foreground">
                            Billing Info
                        </span>
                        <span className="text-xs text-muted-foreground">
                            {taxSettings.tax_enabled
                                ? `Subtotal${discount > 0 ? ' - Discount' : ''} + ${taxSettings.tax_label} ${taxSettings.tax_rate}%`
                                : 'Tax disabled'}
                        </span>
                        {discount > 0 && (
                            <span className="text-xs font-medium text-emerald-700 tabular-nums dark:text-emerald-400">
                                {couponCode ? `${couponCode}: ` : 'Discount: '}-
                                {formatCurrency(discount)}
                            </span>
                        )}
                    </div>
                    <span className="text-2xl font-bold text-primary tabular-nums">
                        {formatCurrency(totalAmount)}
                    </span>
                </div>

                <div className="flex flex-col gap-2">
                    <Label htmlFor="customerName" className="font-semibold">
                        Customer Name
                    </Label>
                    <Input
                        id="customerName"
                        type="text"
                        placeholder="Customer name…"
                        autoComplete="off"
                        className="h-12 text-base font-medium md:text-lg"
                        value={customerName}
                        onChange={(e) => setCustomerName(e.target.value)}
                    />
                </div>

                <div className="grid gap-4 py-2">
                    <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                        <div className="flex flex-col gap-2">
                            <Label htmlFor="table">
                                Table No.{' '}
                                {!taxSettings.require_table_number && (
                                    <span className="text-xs font-normal text-muted-foreground">
                                        (Optional)
                                    </span>
                                )}
                            </Label>
                            <Input
                                id="table"
                                type="number"
                                min={taxSettings.require_table_number ? 1 : 0}
                                placeholder={
                                    taxSettings.require_table_number
                                        ? 'e.g. 12'
                                        : '0 for takeaway'
                                }
                                className="h-11 text-base md:text-sm"
                                value={tableNumber}
                                onChange={(e) =>
                                    setTableNumber(
                                        e.target.value
                                            ? Number(e.target.value)
                                            : '',
                                    )
                                }
                            />
                        </div>

                        <div className="flex flex-col gap-2">
                            <Label>Payment Method</Label>
                            <div className="grid grid-cols-2 gap-3">
                                {paymentAvailability.cash_enabled && (
                                    <button
                                        type="button"
                                        onClick={() => setPaymentMethod('cash')}
                                        className={`flex min-h-11 cursor-pointer items-center justify-center gap-2 rounded-lg border px-3 py-2 text-xs font-medium transition-colors focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none ${
                                            paymentMethod === 'cash'
                                                ? 'border-primary bg-primary/10 text-primary'
                                                : 'border-input bg-background text-muted-foreground hover:bg-muted'
                                        }`}
                                    >
                                        <Banknote
                                            className="h-4 w-4"
                                            aria-hidden="true"
                                        />
                                        <span>Cash</span>
                                    </button>
                                )}

                                {paymentAvailability.non_cash_enabled && (
                                    <button
                                        type="button"
                                        onClick={() =>
                                            setPaymentMethod('transfer')
                                        }
                                        className={`flex min-h-11 cursor-pointer items-center justify-center gap-2 rounded-lg border px-3 py-2 text-xs font-medium transition-colors focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none ${
                                            paymentMethod === 'transfer'
                                                ? 'border-primary bg-primary/10 text-primary'
                                                : 'border-input bg-background text-muted-foreground hover:bg-muted'
                                        }`}
                                    >
                                        <QrCode
                                            className="h-4 w-4"
                                            aria-hidden="true"
                                        />
                                        <span>{paymentConfig.label}</span>
                                    </button>
                                )}
                            </div>
                        </div>
                    </div>

                    {paymentMethod === 'cash' && (
                        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                            <div className="flex flex-col gap-2">
                                <Label htmlFor="payment">Amount Received</Label>
                                <div className="relative">
                                    <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3">
                                        <span className="font-semibold text-muted-foreground">
                                            Rp
                                        </span>
                                    </div>
                                    <Input
                                        id="payment"
                                        type="number"
                                        min={0}
                                        className="h-12 pl-9 text-base font-bold tabular-nums md:text-lg"
                                        placeholder="0"
                                        value={paymentAmount}
                                        onChange={(e) =>
                                            setPaymentAmount(
                                                e.target.value
                                                    ? Number(e.target.value)
                                                    : '',
                                            )
                                        }
                                    />
                                </div>
                                <Button
                                    type="button"
                                    variant="outline"
                                    size="sm"
                                    className="mt-1 h-8 w-max text-xs"
                                    onClick={() =>
                                        setPaymentAmount(totalAmount)
                                    }
                                >
                                    Exact Amount
                                </Button>
                            </div>

                            <div className="flex flex-col gap-2">
                                <Label>Change</Label>
                                <div
                                    className={`flex h-12 items-center rounded-md border px-3 text-lg font-bold tabular-nums transition-colors ${
                                        changeAmount > 0
                                            ? 'border-emerald-200 bg-emerald-100 text-emerald-800 dark:border-emerald-800/60 dark:bg-emerald-950/60 dark:text-emerald-300'
                                            : 'border-border bg-muted/50 text-muted-foreground'
                                    }`}
                                >
                                    {formatCurrency(changeAmount)}
                                </div>
                            </div>
                        </div>
                    )}

                    {paymentMethod === 'transfer' && (
                        <div className="rounded-lg border border-blue-200 bg-blue-50 p-4 dark:border-blue-800/60 dark:bg-blue-950/40">
                            <p className="text-sm text-blue-800 dark:text-blue-200">
                                {paymentConfig.flow === 'qr_display'
                                    ? `The ${paymentConfig.label} code will be displayed after you place this order. Confirm payment on the Orders page.`
                                    : `You will continue to ${paymentConfig.label} after clicking the button below.`}
                            </p>
                        </div>
                    )}

                    <div className="flex flex-col gap-2">
                        <Label htmlFor="note">Special Note (Optional)</Label>
                        <Textarea
                            id="note"
                            className="min-h-[100px] text-base md:text-sm"
                            placeholder="Order note…"
                            value={note}
                            onChange={(e) => setNote(e.target.value)}
                        />
                    </div>
                </div>

                <DialogFooter className="mt-4 border-t border-border pt-4">
                    <Button
                        size="lg"
                        className="h-12 w-full rounded-lg text-base font-semibold"
                        disabled={isSubmitDisabled}
                        onClick={handleProcess}
                    >
                        {paymentMethod === 'cash'
                            ? 'Complete Order'
                            : 'Proceed to Payment'}
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
}
