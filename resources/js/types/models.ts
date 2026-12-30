import type { User } from './auth';
import type { PaymentCheckoutPayload } from './settings';
export interface Role {
    id: number;
    role_name: string;
    permissions?: string[];
    created_at?: string;
    updated_at?: string;
}

export interface Category {
    id: number;
    cat_name: string;
    description: string;
    created_at: string;
    updated_at: string;
    deleted_at: string;
}

export interface Item {
    id: number;
    name: string;
    description: string;
    price: number;
    stock: number;
    min_stock: number;
    category_id: number;
    category?: Category;
    img?: string;
    is_active: boolean;
    created_at: string;
    updated_at: string;
    deleted_at: string;
}

export interface Order {
    id: number;
    order_code: string;
    customer_name: string;
    user_id: number;
    discount: number;
    coupon_code?: string | null;
    subtotal: number;
    tax_rate?: number;
    tax: number;
    grand_total: number;
    status: string;
    table_number: number;
    payment_method: string;
    payment_provider?: string | null;
    payment_reference?: string | null;
    payment_amount: number;
    change_amount: number;
    note: string;
    snap_token?: string;
    midtrans_transaction_id?: string;
    created_at: string;
    updated_at: string;
    deleted_at: string;
    user?: User;
    order_items?: OrderItem[];
}

export interface OrderItem {
    id: number;
    order_id: number;
    item_id: number;
    item?: Item;
    quantity: number;
    price: number;
    tax: number;
    total_price: number;
    created_at: string;
    updated_at: string;
}

export interface CheckoutData {
    customerName: string;
    paymentMethod: string;
    paymentAmount: number;
    tableNumber: number | null;
    note: string;
    couponCode?: string | null;
}

export interface AppliedCoupon {
    valid: boolean;
    message: string;
    code: string;
    name: string;
    type: 'fixed' | 'percent';
    value: number;
    maxDiscount: number | null;
    minOrderAmount: number | null;
    discountAmount: number;
    subtotal: number;
    taxAmount: number;
    grandTotal: number;
}

export interface ReceiptItem {
    name: string;
    quantity: number;
    price: number;
    total: number;
}

export interface OrderSuccessData {
    orderCode: string;
    grandTotal: number;
    subtotal: number;
    taxRate?: number;
    taxLabel?: string;
    tax: number;
    discount: number;
    couponCode?: string | null;
    customerName: string;
    cashierName: string;
    tableNumber: number;
    paymentMethod: string;
    paymentProvider?: string | null;
    paymentAmount: number;
    changeAmount: number;
    note: string | null;
    createdAt: string;
    storeName?: string;
    storeAddress?: string;
    storePhone?: string;
    receiptFooter?: string;
    showCashier?: boolean;
    showTable?: boolean;
    items: ReceiptItem[];
    paymentCheckout?: PaymentCheckoutPayload | null;
    snapToken?: string;
    message: string;
}
