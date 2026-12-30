import type { PaymentCheckoutPayload, PaymentClientConfig } from '@/types';

export type OrderStatus =
    'pending' | 'settlement' | 'cooked' | 'served' | 'cancel' | 'expire';
export interface GuestOrder {
    id: string;
    orderCode: string;
    status: OrderStatus;
    createdAt: string;
    grandTotal: number;
    tableNumber: number;
    paymentMethod: 'cash' | 'transfer';
}

export interface GuestOrderDetails extends GuestOrder {
    subtotal: number;
    discount?: number;
    couponCode?: string | null;
    tax: number;
    items: { name: string; quantity: number; price: number; total: number }[];
}

export interface PaymentProps {
    paymentCheckout: Omit<PaymentCheckoutPayload, 'externalReference'> | null;
    paymentConfig: PaymentClientConfig | null;
}
