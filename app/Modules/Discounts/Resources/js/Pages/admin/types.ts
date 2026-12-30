export type CouponType = 'fixed' | 'percent';

export type CouponChannel = 'all' | 'cashier' | 'online_ordering';

export type CouponComputedStatus =
    'active' | 'scheduled' | 'expired' | 'exhausted' | 'inactive';

export interface CouponRecord {
    id: number;
    code: string;
    name: string;
    description: string | null;
    type: CouponType;
    value: number;
    max_discount: number | null;
    min_order_amount: number | null;
    starts_at: string | null;
    ends_at: string | null;
    starts_at_input: string | null;
    ends_at_input: string | null;
    usage_limit: number | null;
    used_count: number;
    channel: CouponChannel;
    is_active: boolean;
    computed_status: CouponComputedStatus;
    created_at: string | null;
}

export interface CouponStats {
    total: number;
    active: number;
    scheduled: number;
    total_redemptions: number;
}

export interface CouponFilters {
    search?: string;
    status?: string;
    channel?: string;
    perPage?: string;
}

export interface CouponsPaginated {
    data: CouponRecord[];
    meta: {
        current_page: number;
        last_page: number;
        from: number | null;
        to: number | null;
        total: number;
        per_page: number;
    };
}
