import { Link, usePage } from '@inertiajs/react';
import type { ReactNode } from 'react';
import { Toaster } from '@/components/ui/sonner';
import { dashboard, home, login } from '@/routes';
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
    const storeAddress = appSettings?.store.address?.trim();
    const storePhone = appSettings?.store.phone?.trim();

    return (
        <div className="public-square flex min-h-screen flex-col bg-[var(--sq-canvas)] font-public-sans text-[var(--sq-ink)]">
            <StorefrontHeader
                storeName={storeName}
                subtitle={subtitle}
                menuUrl={menuUrl}
                cartCount={cartCount}
                checkoutUrl={checkoutUrl}
            />
            {children}
            <footer className="mt-auto border-t border-[#262626] bg-black py-10 text-white">
                <div className="mx-auto flex max-w-[1200px] flex-col gap-6 px-4 text-sm sm:px-6 md:flex-row md:items-center md:justify-between lg:px-10">
                    <div className="space-y-1">
                        <p translate="no" className="font-medium text-white">
                            {storeName}
                        </p>
                        {(storeAddress || storePhone) && (
                            <p className="text-xs leading-5 text-[#b3b3b3]">
                                {[storeAddress, storePhone]
                                    .filter(Boolean)
                                    .join(' | ')}
                            </p>
                        )}
                    </div>
                    <nav
                        aria-label="Navigasi footer toko"
                        className="flex flex-wrap items-center gap-x-5 gap-y-1"
                    >
                        <Link
                            href={home()}
                            className="inline-flex min-h-11 items-center text-white transition-colors hover:text-[#4a95ff] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#4a95ff] motion-reduce:transition-none"
                        >
                            Beranda
                        </Link>
                        <Link
                            href={menuUrl}
                            className="inline-flex min-h-11 items-center text-white transition-colors hover:text-[#4a95ff] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#4a95ff] motion-reduce:transition-none"
                        >
                            Menu
                        </Link>
                        <Link
                            href="/my-orders"
                            className="inline-flex min-h-11 items-center text-white transition-colors hover:text-[#4a95ff] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#4a95ff] motion-reduce:transition-none"
                        >
                            Pesanan Saya
                        </Link>
                        <Link
                            href={auth?.user ? dashboard() : login()}
                            className="inline-flex min-h-11 items-center text-[#b3b3b3] transition-colors hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#4a95ff] motion-reduce:transition-none"
                        >
                            {auth?.user ? 'Dashboard' : 'Masuk Staf'}
                        </Link>
                    </nav>
                </div>
            </footer>
            <Toaster position="bottom-center" richColors />
        </div>
    );
}
