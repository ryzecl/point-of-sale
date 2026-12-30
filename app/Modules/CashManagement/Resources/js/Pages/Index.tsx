import { Head, useForm, usePage } from '@inertiajs/react';
import { ArrowDownLeft, ArrowUpRight, Banknote, CircleCheck } from 'lucide-react';
import type { FormEvent } from 'react';
import { Button } from '@/components/ui/button';
import {
    Card,
    CardContent,
    CardDescription,
    CardHeader,
    CardTitle,
} from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { formatCurrency } from '@/lib/format-utils';

interface Movement {
    id: number;
    type: 'sale' | 'pay_in' | 'pay_out' | 'refund';
    amount: number;
    reason: string | null;
    createdAt: string;
}

interface ShiftSummary {
    id: number;
    openingAmount: number;
    expectedAmount: number;
    openedAt: string;
    openerName: string;
    openingNote: string | null;
    movements: Movement[];
}

interface ClosedShift {
    id: number;
    openingAmount: number;
    expectedAmount: number;
    countedAmount: number;
    variance: number;
    openedAt: string;
    closedAt: string | null;
    openerName: string;
    closerName: string;
    closingNote: string | null;
}

interface DailySummary {
    closedShifts: number;
    cashSales: number;
    cashIn: number;
    cashOut: number;
    cashOver: number;
    cashShort: number;
}

type CashRegisterPageProps = {
    register: { id: number; name: string };
    currentShift: ShiftSummary | null;
    recentShifts: ClosedShift[];
    dailySummary: DailySummary;
    auth: { permissions: string[] };
};

function formatDate(value: string): string {
    return new Date(value).toLocaleString('id-ID', {
        dateStyle: 'medium',
        timeStyle: 'short',
    });
}

function errorText(error: string | undefined): string | null {
    return error ?? null;
}

export default function Index({
    register,
    currentShift,
    recentShifts,
    dailySummary,
}: CashRegisterPageProps) {
    const { auth } = usePage<CashRegisterPageProps>().props;
    const canOpen = auth.permissions.includes('cash.shift.open');
    const canClose = auth.permissions.includes('cash.shift.close');
    const canMoveCash = auth.permissions.includes('cash.movement.manage');

    const openForm = useForm({ opening_amount: '', opening_note: '' });
    const movementForm = useForm({
        type: 'pay_in',
        amount: '',
        reason: '',
    });
    const closeForm = useForm({ counted_amount: '', closing_note: '' });

    const submitOpen = (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        openForm.post('/cash-register/open', { preserveScroll: true });
    };

    const submitMovement = (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        movementForm.post('/cash-register/movements', {
            preserveScroll: true,
            onSuccess: () => movementForm.reset('amount', 'reason'),
        });
    };

    const submitClose = (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        closeForm.post(`/cash-register/${currentShift?.id}/close`, {
            preserveScroll: true,
        });
    };

    return (
        <>
            <Head title="Cash Closing" />
            <main className="space-y-6 p-4 sm:p-6">
                <header className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
                    <div>
                        <p className="text-sm font-medium text-zinc-600 dark:text-zinc-300">
                            Operasional kas
                        </p>
                        <h1 className="text-2xl font-semibold tracking-tight">
                            Closing kas
                        </h1>
                        <p className="mt-1 text-sm text-muted-foreground">
                            {register.name} · Satu shift aktif untuk laci ini
                        </p>
                    </div>
                    {currentShift && (
                        <div className="rounded-lg border border-emerald-700/30 bg-emerald-50 px-3 py-2 text-sm text-emerald-900 dark:bg-emerald-950/30 dark:text-emerald-100">
                            Shift aktif sejak {formatDate(currentShift.openedAt)}
                        </div>
                    )}
                </header>

                <section aria-label="Ringkasan closing hari ini" className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
                    <Card>
                        <CardHeader className="pb-2">
                            <CardTitle className="text-sm font-medium">
                                Shift ditutup hari ini
                            </CardTitle>
                        </CardHeader>
                        <CardContent className="text-2xl font-semibold tabular-nums">
                            {dailySummary.closedShifts}
                        </CardContent>
                    </Card>
                    <Card>
                        <CardHeader className="pb-2">
                            <CardTitle className="text-sm font-medium">
                                Penjualan tunai
                            </CardTitle>
                        </CardHeader>
                        <CardContent className="text-xl font-semibold tabular-nums">
                            {formatCurrency(dailySummary.cashSales)}
                        </CardContent>
                    </Card>
                    <Card>
                        <CardHeader className="pb-2">
                            <CardTitle className="text-sm font-medium">
                                Uang masuk / keluar
                            </CardTitle>
                        </CardHeader>
                        <CardContent className="text-sm font-semibold tabular-nums">
                            <span className="text-emerald-700 dark:text-emerald-300">
                                +{formatCurrency(dailySummary.cashIn)}
                            </span>
                            <span className="px-2 text-muted-foreground">/</span>
                            <span className="text-destructive">
                                -{formatCurrency(dailySummary.cashOut)}
                            </span>
                        </CardContent>
                    </Card>
                    <Card>
                        <CardHeader className="pb-2">
                            <CardTitle className="text-sm font-medium">
                                Lebih / kurang gabungan
                            </CardTitle>
                        </CardHeader>
                        <CardContent className="text-xl font-semibold tabular-nums">
                            <span className="text-emerald-700 dark:text-emerald-300">
                                +{formatCurrency(dailySummary.cashOver)}
                            </span>
                            <span className="px-2 text-muted-foreground">/</span>
                            <span className="text-destructive">
                                -{formatCurrency(dailySummary.cashShort)}
                            </span>
                        </CardContent>
                    </Card>
                </section>

                {!currentShift ? (
                    <Card className="max-w-2xl">
                        <CardHeader>
                            <CardTitle>Buka shift kas</CardTitle>
                            <CardDescription>
                                Hitung uang fisik di laci, lalu masukkan sebagai saldo awal.
                                Pembayaran tunai di POS memerlukan shift terbuka.
                            </CardDescription>
                        </CardHeader>
                        <CardContent>
                            {canOpen ? (
                                <form className="space-y-4" onSubmit={submitOpen}>
                                    <div className="space-y-2">
                                        <Label htmlFor="opening_amount" required>
                                            Saldo awal kas
                                        </Label>
                                        <Input
                                            id="opening_amount"
                                            type="number"
                                            min="0"
                                            step="1"
                                            inputMode="numeric"
                                            className="min-h-11 text-base"
                                            value={openForm.data.opening_amount}
                                            onChange={(event) =>
                                                openForm.setData(
                                                    'opening_amount',
                                                    event.target.value,
                                                )
                                            }
                                            aria-invalid={Boolean(
                                                openForm.errors.opening_amount,
                                            )}
                                        />
                                        {errorText(openForm.errors.opening_amount) && (
                                            <p className="text-sm text-destructive">
                                                {openForm.errors.opening_amount}
                                            </p>
                                        )}
                                    </div>
                                    <div className="space-y-2">
                                        <Label htmlFor="opening_note">Catatan pembukaan</Label>
                                        <Textarea
                                            id="opening_note"
                                            value={openForm.data.opening_note}
                                            onChange={(event) =>
                                                openForm.setData(
                                                    'opening_note',
                                                    event.target.value,
                                                )
                                            }
                                            placeholder="Opsional"
                                        />
                                    </div>
                                    <Button
                                        type="submit"
                                        disabled={openForm.processing}
                                        className="min-h-11"
                                    >
                                        <Banknote className="size-4" aria-hidden="true" />
                                        Buka shift
                                    </Button>
                                </form>
                            ) : (
                                <p className="text-sm text-muted-foreground">
                                    Kamu tidak memiliki izin untuk membuka shift kas.
                                </p>
                            )}
                        </CardContent>
                    </Card>
                ) : (
                    <>
                        <div className="grid gap-4 sm:grid-cols-2">
                            <Card>
                                <CardHeader className="pb-2">
                                    <CardTitle className="text-sm font-medium">
                                        Modal awal
                                    </CardTitle>
                                </CardHeader>
                                <CardContent className="text-2xl font-semibold tabular-nums">
                                    {formatCurrency(currentShift.openingAmount)}
                                </CardContent>
                            </Card>
                            <Card>
                                <CardHeader className="pb-2">
                                    <CardTitle className="text-sm font-medium">
                                        Kas yang diharapkan
                                    </CardTitle>
                                </CardHeader>
                                <CardContent className="text-2xl font-semibold tabular-nums">
                                    {formatCurrency(currentShift.expectedAmount)}
                                </CardContent>
                            </Card>
                        </div>

                        <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
                            <Card>
                                <CardHeader>
                                    <CardTitle>Pergerakan shift ini</CardTitle>
                                    <CardDescription>
                                        Penjualan tunai, uang masuk, dan uang keluar.
                                        Transfer dan QRIS tidak mengubah saldo laci.
                                    </CardDescription>
                                </CardHeader>
                                <CardContent className="space-y-4">
                                    {canMoveCash && (
                                        <form
                                            className="grid gap-3 rounded-lg border p-4 sm:grid-cols-2"
                                            onSubmit={submitMovement}
                                        >
                                            <div className="space-y-2">
                                                <Label htmlFor="movement_type" required>
                                                    Jenis
                                                </Label>
                                                <select
                                                    id="movement_type"
                                                    className="min-h-11 w-full rounded-md border border-input bg-background px-3 text-base"
                                                    value={movementForm.data.type}
                                                    onChange={(event) =>
                                                        movementForm.setData(
                                                            'type',
                                                            event.target.value,
                                                        )
                                                    }
                                                >
                                                    <option value="pay_in">Uang masuk</option>
                                                    <option value="pay_out">Uang keluar</option>
                                                </select>
                                            </div>
                                            <div className="space-y-2">
                                                <Label htmlFor="movement_amount" required>
                                                    Nominal
                                                </Label>
                                                <Input
                                                    id="movement_amount"
                                                    type="number"
                                                    min="1"
                                                    step="1"
                                                    inputMode="numeric"
                                                    className="min-h-11 text-base"
                                                    value={movementForm.data.amount}
                                                    onChange={(event) =>
                                                        movementForm.setData(
                                                            'amount',
                                                            event.target.value,
                                                        )
                                                    }
                                                />
                                            </div>
                                            <div className="space-y-2 sm:col-span-2">
                                                <Label htmlFor="movement_reason" required>
                                                    Alasan
                                                </Label>
                                                <Input
                                                    id="movement_reason"
                                                    value={movementForm.data.reason}
                                                    onChange={(event) =>
                                                        movementForm.setData(
                                                            'reason',
                                                            event.target.value,
                                                        )
                                                    }
                                                    className="min-h-11 text-base"
                                                    maxLength={1000}
                                                />
                                            </div>
                                            {movementForm.errors.amount && (
                                                <p className="text-sm text-destructive sm:col-span-2">
                                                    {movementForm.errors.amount}
                                                </p>
                                            )}
                                            {movementForm.errors.reason && (
                                                <p className="text-sm text-destructive sm:col-span-2">
                                                    {movementForm.errors.reason}
                                                </p>
                                            )}
                                            <div className="sm:col-span-2">
                                                <Button
                                                    type="submit"
                                                    variant="outline"
                                                    disabled={movementForm.processing}
                                                    className="min-h-11"
                                                >
                                                    Catat pergerakan kas
                                                </Button>
                                            </div>
                                        </form>
                                    )}

                                    {currentShift.movements.length === 0 ? (
                                        <p className="rounded-lg border border-dashed p-5 text-sm text-muted-foreground">
                                            Belum ada pergerakan kas pada shift ini.
                                        </p>
                                    ) : (
                                        <ul className="divide-y rounded-lg border">
                                            {currentShift.movements.map((movement) => {
                                                const isInflow =
                                                    movement.type === 'sale' ||
                                                    movement.type === 'pay_in';
                                                const label = {
                                                    sale: 'Penjualan tunai',
                                                    pay_in: 'Uang masuk',
                                                    pay_out: 'Uang keluar',
                                                    refund: 'Refund tunai',
                                                }[movement.type];

                                                return (
                                                    <li
                                                        key={movement.id}
                                                        className="flex items-start justify-between gap-4 p-3"
                                                    >
                                                        <div className="flex min-w-0 items-start gap-3">
                                                            <span className="mt-0.5 rounded-md bg-muted p-2">
                                                                {isInflow ? (
                                                                    <ArrowDownLeft
                                                                        className="size-4"
                                                                        aria-hidden="true"
                                                                    />
                                                                ) : (
                                                                    <ArrowUpRight
                                                                        className="size-4"
                                                                        aria-hidden="true"
                                                                    />
                                                                )}
                                                            </span>
                                                            <div className="min-w-0">
                                                                <p className="font-medium">
                                                                    {label}
                                                                </p>
                                                                <p className="truncate text-sm text-muted-foreground">
                                                                    {movement.reason ||
                                                                        formatDate(
                                                                            movement.createdAt,
                                                                        )}
                                                                </p>
                                                            </div>
                                                        </div>
                                                        <p className="shrink-0 font-medium tabular-nums">
                                                            {isInflow ? '+' : '-'}
                                                            {formatCurrency(movement.amount)}
                                                        </p>
                                                    </li>
                                                );
                                            })}
                                        </ul>
                                    )}
                                </CardContent>
                            </Card>

                            <Card>
                                <CardHeader>
                                    <CardTitle>Tutup shift</CardTitle>
                                    <CardDescription>
                                        Hitung uang fisik di laci. Catatan wajib jika ada selisih.
                                    </CardDescription>
                                </CardHeader>
                                <CardContent>
                                    {canClose ? (
                                        <form className="space-y-4" onSubmit={submitClose}>
                                            <div className="space-y-2">
                                                <Label htmlFor="counted_amount" required>
                                                    Kas fisik hasil hitung
                                                </Label>
                                                <Input
                                                    id="counted_amount"
                                                    type="number"
                                                    min="0"
                                                    step="1"
                                                    inputMode="numeric"
                                                    className="min-h-11 text-base"
                                                    value={closeForm.data.counted_amount}
                                                    onChange={(event) =>
                                                        closeForm.setData(
                                                            'counted_amount',
                                                            event.target.value,
                                                        )
                                                    }
                                                />
                                                {closeForm.errors.counted_amount && (
                                                    <p className="text-sm text-destructive">
                                                        {closeForm.errors.counted_amount}
                                                    </p>
                                                )}
                                            </div>
                                            <div className="space-y-2">
                                                <Label htmlFor="closing_note">
                                                    Catatan penutupan atau selisih
                                                </Label>
                                                <Textarea
                                                    id="closing_note"
                                                    value={closeForm.data.closing_note}
                                                    onChange={(event) =>
                                                        closeForm.setData(
                                                            'closing_note',
                                                            event.target.value,
                                                        )
                                                    }
                                                    placeholder="Wajib diisi jika kas fisik tidak cocok"
                                                    aria-invalid={Boolean(
                                                        closeForm.errors.closing_note,
                                                    )}
                                                />
                                                {closeForm.errors.closing_note && (
                                                    <p className="text-sm text-destructive">
                                                        {closeForm.errors.closing_note}
                                                    </p>
                                                )}
                                            </div>
                                            <Button
                                                type="submit"
                                                disabled={closeForm.processing}
                                                variant="destructive"
                                                className="min-h-11"
                                            >
                                                <CircleCheck
                                                    className="size-4"
                                                    aria-hidden="true"
                                                />
                                                Tutup shift dan simpan hitungan
                                            </Button>
                                        </form>
                                    ) : (
                                        <p className="text-sm text-muted-foreground">
                                            Kamu tidak memiliki izin untuk menutup shift kas.
                                        </p>
                                    )}
                                </CardContent>
                            </Card>
                        </div>
                    </>
                )}

                <Card>
                    <CardHeader>
                        <CardTitle>Riwayat closing</CardTitle>
                        <CardDescription>
                            Maksimal 20 shift terakhir. Catatan dan selisih tersimpan untuk audit.
                        </CardDescription>
                    </CardHeader>
                    <CardContent>
                        {recentShifts.length === 0 ? (
                            <p className="text-sm text-muted-foreground">
                                Belum ada shift yang ditutup.
                            </p>
                        ) : (
                            <div className="overflow-x-auto">
                                <table className="w-full min-w-[680px] text-left text-sm">
                                    <thead className="border-b text-muted-foreground">
                                        <tr>
                                            <th className="py-3 pr-4 font-medium">Ditutup</th>
                                            <th className="py-3 pr-4 font-medium">Kasir</th>
                                            <th className="py-3 pr-4 text-right font-medium">
                                                Diharapkan
                                            </th>
                                            <th className="py-3 pr-4 text-right font-medium">
                                                Aktual
                                            </th>
                                            <th className="py-3 text-right font-medium">
                                                Selisih
                                            </th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y">
                                        {recentShifts.map((shift) => (
                                            <tr key={shift.id}>
                                                <td className="py-3 pr-4">
                                                    {shift.closedAt
                                                        ? formatDate(shift.closedAt)
                                                        : '—'}
                                                </td>
                                                <td className="py-3 pr-4">
                                                    {shift.closerName}
                                                    <span className="block text-xs text-muted-foreground">
                                                        Dibuka oleh {shift.openerName}
                                                    </span>
                                                </td>
                                                <td className="py-3 pr-4 text-right tabular-nums">
                                                    {formatCurrency(shift.expectedAmount)}
                                                </td>
                                                <td className="py-3 pr-4 text-right tabular-nums">
                                                    {formatCurrency(shift.countedAmount)}
                                                </td>
                                                <td className="py-3 text-right tabular-nums">
                                                    {formatCurrency(shift.variance)}
                                                    {shift.closingNote && (
                                                        <span className="block max-w-48 truncate text-xs text-muted-foreground">
                                                            {shift.closingNote}
                                                        </span>
                                                    )}
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        )}
                    </CardContent>
                </Card>
            </main>
        </>
    );
}

Index.layout = {
    breadcrumbs: [{ title: 'Cash Closing', href: '/cash-register' }],
};
