import { Badge } from '@/components/ui/badge';
import type { CouponChannel, CouponComputedStatus } from '../types';

const STATUS_STYLES: Record<
    CouponComputedStatus,
    { label: string; className: string }
> = {
    active: {
        label: 'Active',
        className:
            'border border-emerald-200 bg-emerald-100 text-emerald-800 dark:border-emerald-800/60 dark:bg-emerald-950/60 dark:text-emerald-300',
    },
    scheduled: {
        label: 'Scheduled',
        className:
            'border border-blue-200 bg-blue-100 text-blue-800 dark:border-blue-800/60 dark:bg-blue-950/60 dark:text-blue-300',
    },
    exhausted: {
        label: 'Quota Reached',
        className:
            'border border-amber-200 bg-amber-100 text-amber-800 dark:border-amber-800/60 dark:bg-amber-950/60 dark:text-amber-300',
    },
    expired: {
        label: 'Expired',
        className:
            'border border-red-200 bg-red-100 text-red-800 dark:border-red-800/60 dark:bg-red-950/60 dark:text-red-300',
    },
    inactive: {
        label: 'Disabled',
        className:
            'border border-border bg-zinc-100 text-zinc-700 dark:bg-zinc-800 dark:text-zinc-300',
    },
};

export function CouponStatusBadge({
    status,
}: {
    status: CouponComputedStatus;
}) {
    const config = STATUS_STYLES[status] ?? STATUS_STYLES.inactive;

    return (
        <Badge className={`font-mono text-[10px] ${config.className}`}>
            {config.label}
        </Badge>
    );
}

export function getChannelLabel(channel: CouponChannel): string {
    switch (channel) {
        case 'cashier':
            return 'Cashier';
        case 'online_ordering':
            return 'Online';
        default:
            return 'All Channels';
    }
}
