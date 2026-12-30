export interface StoreSettings {
    name: string;
    address: string;
    phone: string;
    receipt_footer: string;
    show_cashier_on_receipt: boolean;
    show_table_on_receipt: boolean;
}

export interface TaxOrderSettings {
    tax_enabled: boolean;
    tax_rate: number;
    tax_rate_decimal: number;
    tax_label: string;
    order_prefix: string;
    require_table_number: boolean;
    default_min_stock: number;
}

export interface PaymentAvailability {
    cash_enabled: boolean;
    non_cash_enabled: boolean;
    active_provider: string;
}

export interface PublicAppSettings {
    store: StoreSettings;
    tax: TaxOrderSettings;
    payment: PaymentAvailability;
    modules?: Record<string, boolean>;
}

export interface ModuleOptionAdminItem {
    key: string;
    label: string;
    description: string;
    value: boolean;
}

export interface ModuleAdminItem {
    key: string;
    name: string;
    description: string;
    category: 'core' | 'operations' | 'channels' | 'analytics' | string;
    enabled: boolean;
    default_enabled: boolean;
    locked: boolean;
    dependencies: string[];
    impact: string;
    options?: ModuleOptionAdminItem[];
}

export type PaymentFlowType =
    'snap_popup' | 'redirect_url' | 'qr_display' | 'manual_confirm';

export interface PaymentClientConfig {
    provider: string;
    label: string;
    flow: PaymentFlowType;
    configured: boolean;
    clientKey?: string;
    snapUrl?: string;
    isProduction?: boolean;
    qrImageUrl?: string | null;
    instructions?: string;
}

export interface PaymentCheckoutPayload {
    provider: string;
    flow: PaymentFlowType;
    snapToken: string | null;
    checkoutUrl: string | null;
    qrImageUrl: string | null;
    instructions: string | null;
    externalReference: string | null;
}

export interface AvailablePaymentProvider {
    key: string;
    label: string;
    description: string;
    supports_webhooks: boolean;
    configured: boolean;
}

export interface AdminPaymentSettings {
    cash_enabled: boolean;
    non_cash_enabled: boolean;
    active_provider: string;
    midtrans: {
        is_production: boolean;
        client_key: string;
        snap_url: string;
        has_server_key: boolean;
        server_key_masked: string | null;
        server_key_source: 'database' | 'env' | 'none';
        has_signature_key: boolean;
        signature_key_masked: string | null;
        signature_key_source: 'database' | 'env' | 'server_key' | 'none';
        webhook_url: string;
        legacy_webhook_url: string;
    };
    manual_qris: {
        label: string;
        instructions: string;
        image_url: string;
        has_image: boolean;
    };
}

export interface PaymentTestResult {
    provider: string;
    label: string;
    ok: boolean;
    message: string;
}
