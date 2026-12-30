import { Head, router, useForm } from '@inertiajs/react';
import {
    Copy,
    ExternalLink,
    Loader2,
    Plus,
    Power,
    QrCode,
    Trash2,
} from 'lucide-react';
import type { FormEvent } from 'react';
import { useState } from 'react';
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
import { formatDateTime } from '@/lib/date-utils';

interface TableTokenRow {
    id: number;
    table_number: number;
    token: string;
    public_url: string;
    expires_at: string;
    is_active: boolean;
    is_valid: boolean;
}

interface TablesPageProps {
    tableTokens: TableTokenRow[];
}

export default function Tables({ tableTokens }: TablesPageProps) {
    const [deleteTarget, setDeleteTarget] = useState<TableTokenRow | null>(
        null,
    );

    const { data, setData, post, processing, errors, reset } = useForm({
        table_number: '',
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

    return (
        <div className="space-y-6 p-4 md:p-6">
            <Head title="Table QR Links" />

            <Heading
                title="Table QR Links"
                description="Generate and manage public self-ordering links for dine-in tables."
            />

            <Card className="surface-ring border border-border bg-card">
                <CardHeader>
                    <CardTitle className="text-base">
                        Generate New Table Link
                    </CardTitle>
                    <CardDescription>
                        Share the generated link or turn it into a printed QR
                        code placed on the table.
                    </CardDescription>
                </CardHeader>
                <CardContent>
                    <form
                        onSubmit={handleCreate}
                        className="grid gap-4 sm:grid-cols-3 sm:items-end"
                    >
                        <div className="space-y-2">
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

                        <div className="space-y-2">
                            <Label htmlFor="valid-hours" required>
                                Valid Duration (Hours)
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

                        <Button
                            type="submit"
                            disabled={processing}
                            className="min-h-11 gap-2"
                        >
                            {processing ? (
                                <Loader2
                                    className="size-4 animate-spin"
                                    aria-hidden="true"
                                />
                            ) : (
                                <Plus className="size-4" aria-hidden="true" />
                            )}
                            Generate Link
                        </Button>
                    </form>
                </CardContent>
            </Card>

            <Card className="surface-ring border border-border bg-card">
                <CardHeader>
                    <CardTitle className="text-base">
                        Active &amp; Saved Table Links
                    </CardTitle>
                    <CardDescription>
                        Orders placed via these links arrive in Orders with
                        Pending status.
                    </CardDescription>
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
                                Generate a link above to let guests self-order
                                from their table.
                            </p>
                        </div>
                    ) : (
                        <div className="divide-y divide-border rounded-lg border border-border">
                            {tableTokens.map((row) => (
                                <div
                                    key={row.id}
                                    className="flex flex-col gap-4 p-4 lg:flex-row lg:items-center lg:justify-between"
                                >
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
                                        </div>
                                        <p className="truncate font-mono text-xs text-muted-foreground">
                                            {row.public_url}
                                        </p>
                                        <p className="text-xs text-muted-foreground tabular-nums">
                                            Expires{' '}
                                            {formatDateTime(row.expires_at)}
                                        </p>
                                    </div>

                                    <div className="flex flex-wrap items-center gap-2">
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
                                            onClick={() => handleToggle(row)}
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
                                            variant="ghost"
                                            size="icon"
                                            aria-label={`Delete link for table ${row.table_number}`}
                                            className="h-10 w-10 text-destructive hover:bg-destructive/10 hover:text-destructive dark:text-red-400"
                                            onClick={() => setDeleteTarget(row)}
                                        >
                                            <Trash2
                                                className="size-4"
                                                aria-hidden="true"
                                            />
                                        </Button>
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}
                </CardContent>
            </Card>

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
