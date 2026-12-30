import type { OrderStatus } from '../types';

export const statusLabels: Record<OrderStatus, string> = {
    pending: 'Menunggu bayar',
    settlement: 'Dibayar',
    cooked: 'Siap disajikan',
    served: 'Selesai',
    expire: 'Kedaluwarsa',
    cancel: 'Dibatalkan',
};

function getStatusPillClass(status: OrderStatus): string {
    switch (status) {
        case 'settlement':
        case 'served':
            return 'border border-[var(--sq-green)] bg-[var(--sq-canvas)] text-[var(--sq-green)]';
        case 'cooked':
            return 'border border-[var(--sq-blue)] bg-[var(--sq-canvas)] text-[var(--sq-blue)]';
        case 'cancel':
        case 'expire':
            return 'border border-[var(--sq-critical)] bg-[var(--sq-canvas)] text-[var(--sq-critical)]';
        default:
            return 'border border-[var(--sq-control-border)] bg-[var(--sq-cream)] text-[var(--sq-ink)]';
    }
}

export default function OrderStatusBadge({ status }: { status: OrderStatus }) {
    return (
        <span
            className={`inline-flex items-center rounded-full px-3 py-1 text-xs font-medium ${getStatusPillClass(status)}`}
        >
            {statusLabels[status]}
        </span>
    );
}
