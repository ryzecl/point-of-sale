import { Link } from '@inertiajs/react';
import { Moon, ShoppingBag, Sun } from 'lucide-react';
import AppLogoIcon from '@/components/app-logo-icon';
import { useAppearance } from '@/hooks/use-appearance';

interface StorefrontHeaderProps {
    storeName: string;
    subtitle?: string;
    menuUrl: string;
    cartCount?: number;
    checkoutUrl?: string;
}

export function StorefrontHeader({
    storeName,
    subtitle,
    menuUrl,
    cartCount = 0,
    checkoutUrl,
}: StorefrontHeaderProps) {
    const { resolvedAppearance, updateAppearance } = useAppearance();

    return (
        <header className="sticky top-0 z-40 border-b border-[var(--sq-hairline)] bg-[var(--sq-canvas)]">
            <div className="mx-auto flex min-h-[72px] max-w-[1200px] flex-wrap items-center justify-between gap-x-4 px-4 py-2 sm:px-6 lg:px-10">
                <Link
                    href={menuUrl}
                    className="flex min-h-11 min-w-0 flex-1 items-center gap-2.5 rounded-full pr-2 text-[var(--sq-ink)] transition-colors hover:text-[var(--sq-blue)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--sq-blue)] motion-reduce:transition-none"
                >
                    <span className="flex size-8 shrink-0 items-center justify-center rounded-[4px] bg-[var(--sq-ink)] text-[var(--sq-canvas)]">
                        <AppLogoIcon
                            className="size-4 fill-current"
                            aria-hidden="true"
                        />
                    </span>
                    <div className="min-w-0">
                        <p
                            translate="no"
                            className="truncate text-sm font-medium tracking-tight sm:text-base"
                        >
                            {storeName}
                        </p>
                        {subtitle && (
                            <p className="truncate text-xs text-[var(--sq-ink-muted)]">
                                {subtitle}
                            </p>
                        )}
                    </div>
                </Link>

                <nav
                    aria-label="Navigasi toko"
                    className="order-last flex w-full flex-wrap items-center gap-1 pt-2 sm:order-0 sm:w-auto sm:pt-0"
                >
                    <Link
                        href={menuUrl}
                        className="inline-flex min-h-11 items-center rounded-full px-3.5 text-sm font-medium text-[var(--sq-ink)] transition-colors hover:bg-[var(--sq-cream)] hover:text-[var(--sq-blue)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--sq-blue)] motion-reduce:transition-none"
                    >
                        Menu
                    </Link>
                    <Link
                        href="/my-orders"
                        className="inline-flex min-h-11 items-center rounded-full px-3.5 text-sm font-medium text-[var(--sq-ink)] transition-colors hover:bg-[var(--sq-cream)] hover:text-[var(--sq-blue)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--sq-blue)] motion-reduce:transition-none"
                    >
                        Pesanan Saya
                    </Link>
                    {checkoutUrl && (
                        <Link
                            href={checkoutUrl}
                            aria-label={`Lihat keranjang, ${cartCount} item`}
                            className="sq-btn-primary ml-auto px-4 text-sm sm:ml-1"
                        >
                            <ShoppingBag
                                className="size-4"
                                aria-hidden="true"
                            />
                            <span>Keranjang</span>
                            <span className="font-public-mono text-xs tabular-nums">
                                ({cartCount})
                            </span>
                        </Link>
                    )}
                </nav>

                <button
                    type="button"
                    onClick={() =>
                        updateAppearance(
                            resolvedAppearance === 'dark' ? 'light' : 'dark',
                        )
                    }
                    aria-label={
                        resolvedAppearance === 'dark'
                            ? 'Aktifkan tema terang'
                            : 'Aktifkan tema gelap'
                    }
                    className="inline-flex size-11 shrink-0 items-center justify-center rounded-full border border-transparent text-[var(--sq-ink)] transition-colors hover:border-[var(--sq-control-border)] hover:bg-[var(--sq-cream)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--sq-blue)] motion-reduce:transition-none"
                >
                    {resolvedAppearance === 'dark' ? (
                        <Sun className="size-4" aria-hidden="true" />
                    ) : (
                        <Moon className="size-4" aria-hidden="true" />
                    )}
                </button>
            </div>
        </header>
    );
}
