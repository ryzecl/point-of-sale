import { Link, usePage } from '@inertiajs/react';
import type { ReactNode } from 'react';
import { Toaster } from '@/components/ui/sonner';
import { dashboard, login } from '@/routes';
import type { PublicAppSettings } from '@/types';
import { StorefrontHeader } from '../Components/StorefrontHeader';

interface StorefrontLayoutProps {
    children: ReactNode;
    subtitle?: string;
    menuUrl?: string;
    cartCount?: number;
    checkoutUrl?: string;
}

export default function StorefrontLayout({
    children,
    subtitle,
    menuUrl = '/menu',
    cartCount,
    checkoutUrl,
}: StorefrontLayoutProps) {
    const { name, appSettings, auth } = usePage<{
        name?: string;
        appSettings?: PublicAppSettings;
        auth?: { user?: unknown };
    }>().props;
    const storeName = appSettings?.store.name ?? name ?? 'Point of Sale';

    return (
        <div className="flex min-h-screen flex-col bg-background text-foreground">
            <StorefrontHeader
                storeName={storeName}
                subtitle={subtitle}
                menuUrl={menuUrl}
                cartCount={cartCount}
                checkoutUrl={checkoutUrl}
            />
            {children}
            <footer className="mt-auto border-t border-border bg-background py-3">
                <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 text-sm text-muted-foreground sm:px-6">
                    <span translate="no">{storeName}</span>
                    <Link
                        href={auth?.user ? dashboard() : login()}
                        className="inline-flex min-h-11 items-center rounded-md font-medium transition-colors hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
                    >
                        {auth?.user ? 'Dashboard' : 'Staff Login'}
                    </Link>
                </div>
            </footer>
            <Toaster position="bottom-center" richColors />
        </div>
    );
}
