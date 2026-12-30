export type User = {
    id: number;
    name: string;
    email: string;
    avatar?: string;
    email_verified_at: string | null;
    two_factor_enabled?: boolean;
    created_at: string;
    updated_at: string;
    role?: {
        id: number;
        role_name: string;
    };
    roles?: string[];
    direct_permissions?: string[];
    revoked_permissions?: string[];
    effective_permissions?: string[];
    has_custom_permissions?: boolean;
    [key: string]: unknown;
};

export type Auth = {
    user: User;
    roles: string[];
    permissions: string[];
};

export type TwoFactorSetupData = {
    svg: string;
    url: string;
};

export type TwoFactorSecretKey = {
    secretKey: string;
};
