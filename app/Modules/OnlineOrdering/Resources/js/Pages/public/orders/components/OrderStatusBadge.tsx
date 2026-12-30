import { Badge } from '@/components/ui/badge';
import { getOrderStatusBadgeClass } from '@/lib/status-styles';
import type { OrderStatus } from '../types';

export const statusLabels: Record<OrderStatus, string> = {
    pending: 'Awaiting payment',
    settlement: 'Paid',
    cooked: 'Ready to serve',
    served: 'Served',
    expire: 'Expired',
    cancel: 'Cancelled',
};

export default function OrderStatusBadge({ status }: { status: OrderStatus }) {
    return (
        <Badge className={getOrderStatusBadgeClass(status)}>
            {statusLabels[status]}
        </Badge>
    );
}
