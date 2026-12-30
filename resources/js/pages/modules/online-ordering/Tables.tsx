import { Head, router, useForm, usePage } from '@inertiajs/react';
import {
    Copy,
    ExternalLink,
    Loader2,
    Plus,
    Power,
    Printer,
    QrCode,
    RefreshCw,
    Trash2,
} from 'lucide-react';
import type { FormEvent } from 'react';
import { useMemo, useRef, useState } from 'react';
import { useReactToPrint } from 'react-to-print';
import { toast } from 'sonner';
import { DeleteConfirmDialog } from '@/components/delete-confirm-dialog';
import Heading from '@/components/heading';
import InputError from '@/components/input-error';
import { Badge } from '@/components/ui/badge';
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
import { Skeleton } from '@/components/ui/skeleton';
import { formatDateTime } from '@/lib/date-utils';
import type { PublicAppSettings } from '@/types';
import { PrintableTableQrCard, useQrDataUrls } from './components/TableQrCard';
import { TableQrCardDialog } from './components/TableQrCardDialog';

interface TableTokenRow {
    id: number;
    table_number: number;
    token: string;
    public_url: string;
    expires_at: string | null;
    is_permanent: boolean;
    is_active: boolean;
    is_valid: boolean;
}

interface TablesPageProps {
    tableTokens: TableTokenRow[];
    storePin: {
        code: string;
        required: boolean;
    };
}

export default function Tables({ tableTokens, storePin }: TablesPageProps) {
    const { name, appSettings } = usePage<{
        name?: string;
        appSettings?: PublicAppSettings;
    }>().props;
    const storeName = appSettings?.store.name ?? name ?? 'Point of Sale';
    const storeAddress = appSettings?.store.address ?? '';

    const [deleteTarget, setDeleteTarget] = useState<TableTokenRow | null>(
        null,
    );
    const [regenerateTarget, setRegenerateTarget] =
        useState<TableTokenRow | null>(null);
    const [qrTarget, setQrTarget] = useState<TableTokenRow | null>(null);
    const bulkPrintRef = useRef<HTMLDivElement>(null);

    const urls = useMemo(
        () => tableTokens.map((row) => row.public_url),
        [tableTokens],
    );
    const qrMap = useQrDataUrls(urls);
    const activeTokens = useMemo(
        () => tableTokens.filter((row) => row.is_valid),
        [tableTokens],
    );

    const handleBulkPrint = useReactToPrint({
        contentRef: bulkPrintRef,
        documentTitle: `${storeName}-Table-QR-Cards`,
    });

    const { data, setData, post, processing, errors, reset } = useForm({
        table_number: '',
        is_permanent: true,
        valid_hours: '24',
    });

    const handleCreate = (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();

        post('/online-ordering/tables', {
            preserveScroll: true,
            onSuccess: () => reset(),
        });
    };

    const handleCopy = async (url: string, tableNumber: number) => {
        try {
            await navigator.clipboard.writeText(url);
            toast.success(`Table ${tableNumber} link copied.`);
        } catch {
            toast.error('Failed to copy link.');
        }
    };

    const handleToggle = (token: TableTokenRow) => {
        router.patch(
            `/online-ordering/tables/${token.id}/toggle`,
            {},
            { preserveScroll: true },
        );
    };

    const handleRotatePin = () => {
        router.post(
            '/online-ordering/pin/rotate',
            {},
            { preserveScroll: true },
        );
    };

    return (
        <div className="space-y-6 p-4 md:p-6">
            <Head title="Table QR Links" />

            <Heading
                title="Table QR Links"
                description="Generate permanent table stickers or temporary session QR cards for dine-in self-ordering."
            />

            <Card className="surface-ring border border-border bg-card">
                <CardContent className="flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:justify-between">
                    <div className="space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                            <p className="text-sm font-semibold text-foreground">
                                Today&apos;s Store Order PIN
                            </p>
                            <Badge
                                className={
                                    storePin.required
                                        ? 'border border-emerald-200 bg-emerald-100 font-mono text-[10px] text-emerald-800 dark:border-emerald-800/60 dark:bg-emerald-950/60 dark:text-emerald-300'
                                        : 'border border-border bg-zinc-100 font-mono text-[10px] text-zinc-700 dark:bg-zinc-800 dark:text-zinc-300'
                                }
                            >
                                {storePin.required
                                    ? 'PIN Enforced'
                                    : 'PIN Optional'}
                            </Badge>
                        </div>
                        <p className="text-xs text-muted-foreground">
                            Display this code at the counter or table board so
                            only seated guests can place orders. Toggle
                            enforcement in App Settings -&gt; Feature Modules.
                        </p>
                    </div>
                    <div className="flex items-center gap-3">
                        <span className="rounded-lg border border-border bg-muted px-4 py-2 font-mono text-2xl font-bold tracking-[0.25em] text-foreground tabular-nums">
                            {storePin.code}
                        </span>
                        <Button
                            type="button"
                            variant="outline"
                            onClick={handleRotatePin}
                            className="min-h-11 gap-2"
                        >
                            <RefreshCw
                                className="size-4"
                                aria-hidden="true"
                            />
                            Rotate PIN
                        </Button>
                    </div>
                </CardContent>
            </Card>

            <Card className="surface-ring border border-border bg-card">
                <CardHeader>
                    <CardTitle className="text-base">
                        Generate New Table Link
                    </CardTitle>
                    <CardDescription>
                        Use Permanent for printed stickers placed on tables. Use
                        Temporary for session-based QR codes.
                    </CardDescription>
                </CardHeader>
                <CardContent>
                    <form
                        onSubmit={handleCreate}
                        className="grid gap-4 md:grid-cols-12 md:items-end"
                    >
                        <div className="space-y-2 md:col-span-3">
                            <Label htmlFor="table-number" required>
                                Table Number
                            </Label>
                            <Input
                                id="table-number"
                                type="number"
                                min={1}
                                max={999}
                                value={data.table_number}
                                onChange={(e) =>
                                    setData('table_number', e.target.value)
                                }
                                placeholder="e.g. 5"
                                className="h-11 font-mono text-base tabular-nums md:text-sm"
                                required
                            />
                            <InputError message={errors.table_number} />
                        </div>

                        <div className="space-y-2 md:col-span-4">
                            <Label>QR Validity</Label>
                            <div className="grid grid-cols-2 gap-2">
                                <button
                                    type="button"
                                    aria-pressed={data.is_permanent}
                                    onClick={() =>
                                        setData('is_permanent', true)
                                    }
                                    className={`min-h-11 rounded-md border px-3 text-xs font-medium transition-colors focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none ${
                                        data.is_permanent
                                            ? 'border-primary bg-primary text-primary-foreground'
                                            : 'border-border bg-background text-foreground hover:bg-muted'
                                    }`}
                                >
                                    Permanent
                                </button>
                                <button
                                    type="button"
                                    aria-pressed={!data.is_permanent}
                                    onClick={() =>
                                        setData('is_permanent', false)
                                    }
                                    className={`min-h-11 rounded-md border px-3 text-xs font-medium transition-colors focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none ${
                                        !data.is_permanent
                                            ? 'border-primary bg-primary text-primary-foreground'
                                            : 'border-border bg-background text-foreground hover:bg-muted'
                                    }`}
                                >
                                    Temporary
                                </button>
                            </div>
                        </div>

                        {!data.is_permanent && (
                            <div className="space-y-2 md:col-span-3">
                                <Label htmlFor="valid-hours" required>
                                    Duration (Hours)
                                </Label>
                                <Input
                                    id="valid-hours"
                                    type="number"
                                    min={1}
                                    max={8760}
                                    value={data.valid_hours}
                                    onChange={(e) =>
                                        setData('valid_hours', e.target.value)
                                    }
                                    className="h-11 font-mono text-base tabular-nums md:text-sm"
                                    required
                                />
                                <InputError message={errors.valid_hours} />
                            </div>
                        )}

                        <div
                            className={
                                data.is_permanent
                                    ? 'md:col-span-5 md:flex md:justify-start'
                                    : 'md:col-span-2'
                            }
                        >
                            <Button
                                type="submit"
                                disabled={processing}
                                className="min-h-11 w-full gap-2 md:w-auto"
                            >
                                {processing ? (
                                    <Loader2
                                        className="size-4 animate-spin"
                                        aria-hidden="true"
                                    />
                                ) : (
                                    <Plus
                                        className="size-4"
                                        aria-hidden="true"
                                    />
                                )}
                                Generate Link
                            </Button>
                        </div>
                    </form>
                </CardContent>
            </Card>

            <Card className="surface-ring border border-border bg-card">
                <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                    <div>
                        <CardTitle className="text-base">
                            Active &amp; Saved Table Links
                        </CardTitle>
                        <CardDescription>
                            Orders placed via these QR codes arrive in Orders
                            with Pending status.
                        </CardDescription>
                    </div>
                    {activeTokens.length > 0 && (
                        <Button
                            type="button"
                            variant="outline"
                            onClick={() => handleBulkPrint()}
                            className="min-h-11 shrink-0 gap-2"
                        >
                            <Printer className="size-4" aria-hidden="true" />
                            Print All Active QR ({activeTokens.length})
                        </Button>
                    )}
                </CardHeader>
                <CardContent>
                    {tableTokens.length === 0 ? (
                        <div className="flex flex-col items-center justify-center rounded-lg border border-dashed border-border p-8 text-center">
                            <QrCode
                                className="mb-3 size-8 text-muted-foreground"
                                aria-hidden="true"
                            />
                            <p className="text-sm font-medium text-foreground">
                                No table links yet
                            </p>
                            <p className="mt-1 text-xs text-muted-foreground">
                                Generate a link above to print QR cards for your
                                tables.
                            </p>
                        </div>
                    ) : (
                        <div className="divide-y divide-border rounded-lg border border-border">
                            {tableTokens.map((row) => {
                                const qrDataUrl = qrMap[row.public_url];

                                return (
                                    <div
                                        key={row.id}
                                        className="flex flex-col gap-4 p-4 lg:flex-row lg:items-center lg:justify-between"
                                    >
                                        <div className="flex min-w-0 items-center gap-4">
                                            <button
                                                type="button"
                                                onClick={() => setQrTarget(row)}
                                                aria-label={`View QR card for table ${row.table_number}`}
                                                className="flex size-16 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-border bg-white p-1 transition-colors hover:border-primary focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
                                            >
                                                {qrDataUrl ? (
                                                    <img
                                                        src={qrDataUrl}
                                                        alt={`QR code table ${row.table_number}`}
                                                        className="h-full w-full object-contain"
                                                    />
                                                ) : (
                                                    <Skeleton className="h-full w-full rounded bg-zinc-200" />
                                                )}
                                            </button>

                                            <div className="min-w-0 space-y-1">
                                                <div className="flex flex-wrap items-center gap-2">
                                                    <span className="font-heading text-sm font-semibold text-foreground tabular-nums">
                                                        Table {row.table_number}
                                                    </span>
                                                    <Badge
                                                        className={
                                                            row.is_valid
                                                                ? 'border border-emerald-200 bg-emerald-100 font-mono text-[10px] text-emerald-800 dark:border-emerald-800/60 dark:bg-emerald-950/60 dark:text-emerald-300'
                                                                : 'border border-red-200 bg-red-100 font-mono text-[10px] text-red-800 dark:border-red-800/60 dark:bg-red-950/60 dark:text-red-300'
                                                        }
                                                    >
                                                        {row.is_valid
                                                            ? 'Active'
                                                            : row.is_active
                                                              ? 'Expired'
                                                              : 'Disabled'}
                                                    </Badge>
                                                    {row.is_permanent && (
                                                        <Badge
                                                            variant="secondary"
                                                            className="font-mono text-[10px]"
                                                        >
                                                            Permanent
                                                        </Badge>
                                                    )}
                                                </div>
                                                <p className="truncate font-mono text-xs text-muted-foreground">
                                                    {row.public_url}
                                                </p>
                                                <p className="text-xs text-muted-foreground tabular-nums">
                                                    {row.is_permanent ||
                                                    !row.expires_at
                                                        ? 'Permanent (never expires)'
                                                        : `Expires ${formatDateTime(row.expires_at)}`}
                                                </p>
                                            </div>
                                        </div>

                                        <div className="flex flex-wrap items-center gap-2">
                                            <Button
                                                type="button"
                                                variant="outline"
                                                className="min-h-10 gap-1.5"
                                                onClick={() => setQrTarget(row)}
                                            >
                                                <QrCode
                                                    className="size-3.5"
                                                    aria-hidden="true"
                                                />
                                                QR / Print
                                            </Button>
                                            <Button
                                                type="button"
                                                variant="outline"
                                                className="min-h-10 gap-1.5"
                                                onClick={() =>
                                                    handleCopy(
                                                        row.public_url,
                                                        row.table_number,
                                                    )
                                                }
                                            >
                                                <Copy
                                                    className="size-3.5"
                                                    aria-hidden="true"
                                                />
                                                Copy
                                            </Button>
                                            <Button
                                                asChild
                                                variant="outline"
                                                className="min-h-10 gap-1.5"
                                            >
                                                <a
                                                    href={row.public_url}
                                                    target="_blank"
                                                    rel="noopener noreferrer"
                                                >
                                                    <ExternalLink
                                                        className="size-3.5"
                                                        aria-hidden="true"
                                                    />
                                                    Open
                                                </a>
                                            </Button>
                                            <Button
                                                type="button"
                                                variant="outline"
                                                className="min-h-10 gap-1.5"
                                                onClick={() =>
                                                    handleToggle(row)
                                                }
                                            >
                                                <Power
                                                    className="size-3.5"
                                                    aria-hidden="true"
                                                />
                                                {row.is_active
                                                    ? 'Disable'
                                                    : 'Enable'}
                                            </Button>
                                            <Button
                                                type="button"
                                                variant="outline"
                                                size="icon"
                                                aria-label={`Regenerate QR token for table ${row.table_number}`}
                                                className="h-10 w-10"
                                                onClick={() =>
                                                    setRegenerateTarget(row)
                                                }
                                            >
                                                <RefreshCw
                                                    className="size-4"
                                                    aria-hidden="true"
                                                />
                                            </Button>
                                            <Button
                                                type="button"
                                                variant="ghost"
                                                size="icon"
                                                aria-label={`Delete link for table ${row.table_number}`}
                                                className="h-10 w-10 text-destructive hover:bg-destructive/10 hover:text-destructive dark:text-red-400"
                                                onClick={() =>
                                                    setDeleteTarget(row)
                                                }
                                            >
                                                <Trash2
                                                    className="size-4"
                                                    aria-hidden="true"
                                                />
                                            </Button>
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                    )}
                </CardContent>
            </Card>

            <div className="hidden">
                <div
                    ref={bulkPrintRef}
                    className="grid grid-cols-2 gap-6 bg-white p-6"
                >
                    {activeTokens.map((row) => (
                        <PrintableTableQrCard
                            key={row.id}
                            tableNumber={row.table_number}
                            storeName={storeName}
                            storeAddress={storeAddress}
                            qrDataUrl={qrMap[row.public_url]}
                        />
                    ))}
                </div>
            </div>

            {qrTarget && (
                <TableQrCardDialog
                    open={qrTarget !== null}
                    onOpenChange={(open) => {
                        if (!open) {
                            setQrTarget(null);
                        }
                    }}
                    tableNumber={qrTarget.table_number}
                    publicUrl={qrTarget.public_url}
                    storeName={storeName}
                    storeAddress={storeAddress}
                    qrDataUrl={qrMap[qrTarget.public_url]}
                />
            )}

            {regenerateTarget && (
                <DeleteConfirmDialog
                    open={regenerateTarget !== null}
                    onOpenChange={(open) => {
                        if (!open) {
                            setRegenerateTarget(null);
                        }
                    }}
                    title={`Regenerate QR for Table ${regenerateTarget.table_number}?`}
                    description="The previously printed QR sticker for this table will stop working immediately. Print and replace it after regenerating."
                    confirmLabel="Regenerate QR"
                    onConfirm={() => {
                        router.patch(
                            `/online-ordering/tables/${regenerateTarget.id}/regenerate`,
                            {},
                            {
                                preserveScroll: true,
                                onSuccess: () => setRegenerateTarget(null),
                            },
                        );
                    }}
                />
            )}

            {deleteTarget && (
                <DeleteConfirmDialog
                    open={deleteTarget !== null}
                    onOpenChange={(open) => {
                        if (!open) {
                            setDeleteTarget(null);
                        }
                    }}
                    title={`Delete Table ${deleteTarget.table_number} link?`}
                    description="Guests scanning this existing link will no longer be able to place orders."
                    onConfirm={() => {
                        router.delete(
                            `/online-ordering/tables/${deleteTarget.id}`,
                            {
                                preserveScroll: true,
                                onSuccess: () => setDeleteTarget(null),
                            },
                        );
                    }}
                />
            )}
        </div>
    );
}

Tables.layout = {
    breadcrumbs: [{ title: 'Table QR Links', href: '/online-ordering/tables' }],
};
