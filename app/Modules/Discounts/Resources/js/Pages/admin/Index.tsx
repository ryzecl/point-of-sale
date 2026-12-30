import { Head, router } from '@inertiajs/react';
import {
    CalendarClock,
    CheckCircle2,
    Copy,
    Pencil,
    Plus,
    Power,
    Search,
    TicketPercent,
    Trash2,
    TrendingUp,
    X,
} from 'lucide-react';
import { useState } from 'react';
import { toast } from 'sonner';
import { DeleteConfirmDialog } from '@/components/delete-confirm-dialog';
import Heading from '@/components/heading';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@/components/ui/select';
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from '@/components/ui/table';
import { useFilter } from '@/hooks/use-filter';
import { formatDateTime } from '@/lib/date-utils';
import { formatCurrency } from '@/lib/format-utils';
import { CouponFormDialog } from './components/CouponFormDialog';
import {
    CouponStatusBadge,
    getChannelLabel,
} from './components/CouponStatusBadge';
import type {
    CouponFilters,
    CouponRecord,
    CouponsPaginated,
    CouponStats,
} from './types';

interface IndexProps {
    coupons: CouponsPaginated;
    stats: CouponStats;
    filters?: CouponFilters;
}

export default function Index({ coupons, stats, filters = {} }: IndexProps) {
    const { search, setSearch, applyFilters, handleReset } = useFilter({
        routeName: '/discounts',
        initialFilters: filters,
    });

    const [formOpen, setFormOpen] = useState(false);
    const [editingCoupon, setEditingCoupon] = useState<CouponRecord | null>(
        null,
    );
    const [deleteTarget, setDeleteTarget] = useState<CouponRecord | null>(null);

    const hasActiveFilters = Boolean(
        filters.search || filters.status || filters.channel,
    );

    const openCreate = () => {
        setEditingCoupon(null);
        setFormOpen(true);
    };

    const openEdit = (coupon: CouponRecord) => {
        setEditingCoupon(coupon);
        setFormOpen(true);
    };

    const handleCopyCode = async (code: string) => {
        try {
            await navigator.clipboard.writeText(code);
            toast.success(`Copied coupon code ${code}.`);
        } catch {
            toast.error('Failed to copy coupon code.');
        }
    };

    const handleToggle = (coupon: CouponRecord) => {
        router.patch(
            `/discounts/${coupon.id}/toggle`,
            {},
            { preserveScroll: true },
        );
    };

    const handlePageChange = (page: number) => {
        router.get(
            '/discounts',
            { ...filters, page },
            { preserveState: true, replace: true, preserveScroll: true },
        );
    };

    return (
        <div className="space-y-6 p-4 md:p-6">
            <Head title="Discounts & Coupons" />

            <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                <Heading
                    title="Discounts & Coupons"
                    description="Manage voucher codes with optional validity dates, usage quotas, and minimum purchase rules."
                />
                <Button
                    type="button"
                    onClick={openCreate}
                    className="min-h-11 shrink-0 gap-2"
                >
                    <Plus className="size-4" aria-hidden="true" />
                    Create Coupon
                </Button>
            </div>

            <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
                <Card className="border border-border bg-card surface-ring">
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                        <CardTitle className="text-xs font-medium text-muted-foreground">
                            Total Coupons
                        </CardTitle>
                        <TicketPercent
                            className="size-4 text-muted-foreground"
                            aria-hidden="true"
                        />
                    </CardHeader>
                    <CardContent>
                        <p className="text-2xl font-bold tabular-nums">
                            {stats.total}
                        </p>
                    </CardContent>
                </Card>

                <Card className="border border-border bg-card surface-ring">
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                        <CardTitle className="text-xs font-medium text-muted-foreground">
                            Active Now
                        </CardTitle>
                        <CheckCircle2
                            className="size-4 text-emerald-700 dark:text-emerald-400"
                            aria-hidden="true"
                        />
                    </CardHeader>
                    <CardContent>
                        <p className="text-2xl font-bold tabular-nums">
                            {stats.active}
                        </p>
                    </CardContent>
                </Card>

                <Card className="border border-border bg-card surface-ring">
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                        <CardTitle className="text-xs font-medium text-muted-foreground">
                            Scheduled
                        </CardTitle>
                        <CalendarClock
                            className="size-4 text-blue-700 dark:text-blue-400"
                            aria-hidden="true"
                        />
                    </CardHeader>
                    <CardContent>
                        <p className="text-2xl font-bold tabular-nums">
                            {stats.scheduled}
                        </p>
                    </CardContent>
                </Card>

                <Card className="border border-border bg-card surface-ring">
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                        <CardTitle className="text-xs font-medium text-muted-foreground">
                            Total Redemptions
                        </CardTitle>
                        <TrendingUp
                            className="size-4 text-muted-foreground"
                            aria-hidden="true"
                        />
                    </CardHeader>
                    <CardContent>
                        <p className="text-2xl font-bold tabular-nums">
                            {stats.total_redemptions}
                        </p>
                    </CardContent>
                </Card>
            </div>

            <Card className="border border-border bg-card surface-ring">
                <CardContent className="space-y-4 p-4">
                    <div className="flex flex-col gap-3 md:flex-row md:items-center">
                        <div className="relative flex-1 md:max-w-xs">
                            <Search
                                className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
                                aria-hidden="true"
                            />
                            <Input
                                value={search}
                                onChange={(event) =>
                                    setSearch(event.target.value)
                                }
                                placeholder="Search code or name..."
                                aria-label="Search coupons"
                                className="h-10 pr-9 pl-9 text-base md:text-sm"
                            />
                            {search && (
                                <button
                                    type="button"
                                    onClick={() => setSearch('')}
                                    aria-label="Clear search"
                                    className="absolute top-1/2 right-2.5 -translate-y-1/2 rounded-sm p-0.5 text-muted-foreground transition-colors hover:text-foreground"
                                >
                                    <X
                                        className="size-3.5"
                                        aria-hidden="true"
                                    />
                                </button>
                            )}
                        </div>

                        <Select
                            value={filters.status || 'all'}
                            onValueChange={(value) =>
                                applyFilters({
                                    status: value === 'all' ? undefined : value,
                                })
                            }
                        >
                            <SelectTrigger
                                className="h-10 w-full md:w-44"
                                aria-label="Filter by status"
                            >
                                <SelectValue placeholder="Status" />
                            </SelectTrigger>
                            <SelectContent>
                                <SelectItem value="all">All Status</SelectItem>
                                <SelectItem value="active">Active</SelectItem>
                                <SelectItem value="scheduled">
                                    Scheduled
                                </SelectItem>
                                <SelectItem value="expired">Expired</SelectItem>
                                <SelectItem value="exhausted">
                                    Quota Reached
                                </SelectItem>
                                <SelectItem value="inactive">
                                    Disabled
                                </SelectItem>
                            </SelectContent>
                        </Select>

                        <Select
                            value={filters.channel || 'all_filter'}
                            onValueChange={(value) =>
                                applyFilters({
                                    channel:
                                        value === 'all_filter'
                                            ? undefined
                                            : value,
                                })
                            }
                        >
                            <SelectTrigger
                                className="h-10 w-full md:w-44"
                                aria-label="Filter by channel"
                            >
                                <SelectValue placeholder="Channel" />
                            </SelectTrigger>
                            <SelectContent>
                                <SelectItem value="all_filter">
                                    All Scopes
                                </SelectItem>
                                <SelectItem value="all">
                                    All Channels
                                </SelectItem>
                                <SelectItem value="cashier">
                                    Cashier Only
                                </SelectItem>
                                <SelectItem value="online_ordering">
                                    Online Only
                                </SelectItem>
                            </SelectContent>
                        </Select>

                        {hasActiveFilters && (
                            <Button
                                type="button"
                                variant="ghost"
                                onClick={handleReset}
                                className="h-10 gap-1.5"
                            >
                                <X className="size-4" aria-hidden="true" />
                                Reset
                            </Button>
                        )}
                    </div>

                    {coupons.data.length === 0 ? (
                        <div className="flex flex-col items-center justify-center rounded-lg border border-dashed border-border p-10 text-center">
                            <TicketPercent
                                className="mb-3 size-8 text-muted-foreground"
                                aria-hidden="true"
                            />
                            <p className="text-sm font-medium text-foreground">
                                {hasActiveFilters
                                    ? 'No coupons match your filters'
                                    : 'No coupons created yet'}
                            </p>
                            <p className="mt-1 text-xs text-muted-foreground">
                                {hasActiveFilters
                                    ? 'Try clearing filters to see all coupons.'
                                    : 'Create your first promo code for Cashier or Online Ordering.'}
                            </p>
                        </div>
                    ) : (
                        <div className="overflow-x-auto rounded-lg border border-border">
                            <Table>
                                <TableHeader>
                                    <TableRow className="hover:bg-transparent">
                                        <TableHead>Code &amp; Name</TableHead>
                                        <TableHead>Rule</TableHead>
                                        <TableHead>Validity</TableHead>
                                        <TableHead>Quota</TableHead>
                                        <TableHead>Channel</TableHead>
                                        <TableHead>Status</TableHead>
                                        <TableHead className="text-right">
                                            Actions
                                        </TableHead>
                                    </TableRow>
                                </TableHeader>
                                <TableBody>
                                    {coupons.data.map((coupon) => {
                                        const percentUsed =
                                            coupon.usage_limit !== null &&
                                            coupon.usage_limit > 0
                                                ? Math.min(
                                                      100,
                                                      Math.round(
                                                          (coupon.used_count /
                                                              coupon.usage_limit) *
                                                              100,
                                                      ),
                                                  )
                                                : null;

                                        return (
                                            <TableRow key={coupon.id}>
                                                <TableCell className="min-w-44">
                                                    <div className="flex items-center gap-1.5">
                                                        <span className="font-mono text-sm font-semibold text-foreground">
                                                            {coupon.code}
                                                        </span>
                                                        <button
                                                            type="button"
                                                            onClick={() =>
                                                                handleCopyCode(
                                                                    coupon.code,
                                                                )
                                                            }
                                                            aria-label={`Copy ${coupon.code}`}
                                                            className="rounded p-1 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
                                                        >
                                                            <Copy
                                                                className="size-3.5"
                                                                aria-hidden="true"
                                                            />
                                                        </button>
                                                    </div>
                                                    <p className="text-xs text-muted-foreground">
                                                        {coupon.name}
                                                    </p>
                                                </TableCell>

                                                <TableCell className="min-w-40 tabular-nums">
                                                    <p className="text-sm font-semibold text-foreground">
                                                        {coupon.type ===
                                                        'percent'
                                                            ? `${coupon.value}% off`
                                                            : formatCurrency(
                                                                  coupon.value,
                                                              )}
                                                    </p>
                                                    {coupon.max_discount !==
                                                        null && (
                                                        <p className="text-xs text-muted-foreground">
                                                            Max{' '}
                                                            {formatCurrency(
                                                                coupon.max_discount,
                                                            )}
                                                        </p>
                                                    )}
                                                    {coupon.min_order_amount !==
                                                        null &&
                                                        coupon.min_order_amount >
                                                            0 && (
                                                            <p className="text-xs text-muted-foreground">
                                                                Min order{' '}
                                                                {formatCurrency(
                                                                    coupon.min_order_amount,
                                                                )}
                                                            </p>
                                                        )}
                                                </TableCell>

                                                <TableCell className="min-w-40 text-xs text-muted-foreground tabular-nums">
                                                    {!coupon.starts_at &&
                                                    !coupon.ends_at ? (
                                                        <span>
                                                            Always valid
                                                        </span>
                                                    ) : (
                                                        <div className="space-y-0.5">
                                                            <p>
                                                                From:{' '}
                                                                {coupon.starts_at
                                                                    ? formatDateTime(
                                                                          coupon.starts_at,
                                                                      )
                                                                    : 'Now'}
                                                            </p>
                                                            <p>
                                                                Until:{' '}
                                                                {coupon.ends_at
                                                                    ? formatDateTime(
                                                                          coupon.ends_at,
                                                                      )
                                                                    : 'No expiry'}
                                                            </p>
                                                        </div>
                                                    )}
                                                </TableCell>

                                                <TableCell className="min-w-32 tabular-nums">
                                                    {coupon.usage_limit ===
                                                    null ? (
                                                        <div className="text-xs">
                                                            <span className="font-semibold text-foreground">
                                                                {
                                                                    coupon.used_count
                                                                }
                                                            </span>{' '}
                                                            <span className="text-muted-foreground">
                                                                used (Unlimited)
                                                            </span>
                                                        </div>
                                                    ) : (
                                                        <div className="space-y-1">
                                                            <p className="text-xs font-medium text-foreground">
                                                                {
                                                                    coupon.used_count
                                                                }{' '}
                                                                /{' '}
                                                                {
                                                                    coupon.usage_limit
                                                                }
                                                            </p>
                                                            <div className="h-1.5 w-24 overflow-hidden rounded-full bg-muted">
                                                                <div
                                                                    className="h-full rounded-full bg-primary transition-transform"
                                                                    style={{
                                                                        width: `${percentUsed}%`,
                                                                    }}
                                                                />
                                                            </div>
                                                        </div>
                                                    )}
                                                </TableCell>

                                                <TableCell>
                                                    <Badge
                                                        variant="secondary"
                                                        className="text-[11px] font-normal"
                                                    >
                                                        {getChannelLabel(
                                                            coupon.channel,
                                                        )}
                                                    </Badge>
                                                </TableCell>

                                                <TableCell>
                                                    <CouponStatusBadge
                                                        status={
                                                            coupon.computed_status
                                                        }
                                                    />
                                                </TableCell>

                                                <TableCell className="text-right">
                                                    <div className="inline-flex items-center justify-end gap-1">
                                                        <Button
                                                            type="button"
                                                            variant="ghost"
                                                            size="icon"
                                                            onClick={() =>
                                                                handleToggle(
                                                                    coupon,
                                                                )
                                                            }
                                                            aria-label={
                                                                coupon.is_active
                                                                    ? `Disable ${coupon.code}`
                                                                    : `Enable ${coupon.code}`
                                                            }
                                                            className="size-9"
                                                        >
                                                            <Power
                                                                className="size-4"
                                                                aria-hidden="true"
                                                            />
                                                        </Button>
                                                        <Button
                                                            type="button"
                                                            variant="ghost"
                                                            size="icon"
                                                            onClick={() =>
                                                                openEdit(coupon)
                                                            }
                                                            aria-label={`Edit ${coupon.code}`}
                                                            className="size-9"
                                                        >
                                                            <Pencil
                                                                className="size-4"
                                                                aria-hidden="true"
                                                            />
                                                        </Button>
                                                        <Button
                                                            type="button"
                                                            variant="ghost"
                                                            size="icon"
                                                            onClick={() =>
                                                                setDeleteTarget(
                                                                    coupon,
                                                                )
                                                            }
                                                            aria-label={`Delete ${coupon.code}`}
                                                            className="size-9 text-destructive hover:bg-destructive/10 hover:text-destructive dark:text-red-400"
                                                        >
                                                            <Trash2
                                                                className="size-4"
                                                                aria-hidden="true"
                                                            />
                                                        </Button>
                                                    </div>
                                                </TableCell>
                                            </TableRow>
                                        );
                                    })}
                                </TableBody>
                            </Table>
                        </div>
                    )}

                    {coupons.meta.last_page > 1 && (
                        <div className="flex flex-col items-center justify-between gap-3 pt-2 sm:flex-row">
                            <p className="text-xs text-muted-foreground tabular-nums">
                                Showing {coupons.meta.from ?? 0} to{' '}
                                {coupons.meta.to ?? 0} of {coupons.meta.total}{' '}
                                coupons
                            </p>
                            <div className="flex items-center gap-2">
                                <Button
                                    type="button"
                                    variant="outline"
                                    size="sm"
                                    disabled={coupons.meta.current_page <= 1}
                                    onClick={() =>
                                        handlePageChange(
                                            coupons.meta.current_page - 1,
                                        )
                                    }
                                >
                                    Previous
                                </Button>
                                <span className="text-xs text-muted-foreground tabular-nums">
                                    Page {coupons.meta.current_page} of{' '}
                                    {coupons.meta.last_page}
                                </span>
                                <Button
                                    type="button"
                                    variant="outline"
                                    size="sm"
                                    disabled={
                                        coupons.meta.current_page >=
                                        coupons.meta.last_page
                                    }
                                    onClick={() =>
                                        handlePageChange(
                                            coupons.meta.current_page + 1,
                                        )
                                    }
                                >
                                    Next
                                </Button>
                            </div>
                        </div>
                    )}
                </CardContent>
            </Card>

            <CouponFormDialog
                open={formOpen}
                onOpenChange={setFormOpen}
                coupon={editingCoupon}
            />

            {deleteTarget && (
                <DeleteConfirmDialog
                    open={deleteTarget !== null}
                    onOpenChange={(open) => {
                        if (!open) {
                            setDeleteTarget(null);
                        }
                    }}
                    title={`Delete coupon ${deleteTarget.code}?`}
                    description="Orders that already used this coupon keep their historical discount snapshot."
                    onConfirm={() => {
                        router.delete(`/discounts/${deleteTarget.id}`, {
                            preserveScroll: true,
                            onSuccess: () => setDeleteTarget(null),
                        });
                    }}
                />
            )}
        </div>
    );
}

Index.layout = {
    breadcrumbs: [{ title: 'Discounts', href: '/discounts' }],
};
