import { Head, Link, usePage } from '@inertiajs/react';
import { Menu, Moon, Sun, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import AppLogoIcon from '@/components/app-logo-icon';
import { Button } from '@/components/ui/button';
import { useAppearance } from '@/hooks/use-appearance';
import { dashboard, home, login, register } from '@/routes';
import type { PublicAppSettings } from '@/types';
import Features from './components/Features';
import Footer from './components/Footer';
import HeroSection from './components/HeroSection';
import OnlineOrderDrawer from './components/OnlineOrderDrawer';
import type { LandingOnlineOrderingProps } from './components/OnlineOrderDrawer';
import OrderFlow from './components/OrderFlow';
import RoleAccessMatrix from './components/RoleAccessMatrix';

const navLinks = [
    { label: 'Simulasi', href: '#simulasi' },
    { label: 'Alur Pesanan', href: '#alur' },
    { label: 'Fitur Utama', href: '#modul' },
    { label: 'Hak Akses', href: '#akses' },
];

type WelcomePageProps = {
    auth: {
        user?: unknown;
    };
    name?: string;
    appSettings?: PublicAppSettings;
    onlineOrdering?: LandingOnlineOrderingProps;
};

export default function Welcome({
    canRegister = true,
}: {
    canRegister?: boolean;
}) {
    const { auth, name, appSettings, onlineOrdering } =
        usePage<WelcomePageProps>().props;
    const appName = name || 'Point of Sale';
    const isAuthenticated = Boolean(auth.user);
    const onlineOrderingEnabled = Boolean(
        appSettings?.modules?.online_ordering,
    );
    const showOnlineOrderingNav =
        onlineOrderingEnabled && Boolean(onlineOrdering);
    const { resolvedAppearance, updateAppearance } = useAppearance();
    const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

    useEffect(() => {
        if (!mobileMenuOpen) {
            return;
        }

        const onKeyDown = (event: KeyboardEvent) => {
            if (event.key === 'Escape') {
                setMobileMenuOpen(false);
            }
        };

        window.addEventListener('keydown', onKeyDown);

        return () => window.removeEventListener('keydown', onKeyDown);
    }, [mobileMenuOpen]);

    const toggleTheme = () => {
        updateAppearance(resolvedAppearance === 'dark' ? 'light' : 'dark');
    };

    return (
        <div className="min-h-screen bg-background text-foreground">
            <Head title={`${appName} | Sistem Kasir & Antrean Dapur`} />

            <header className="sticky top-0 z-50 border-b border-border bg-background/95">
                <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4 sm:px-6">
                    <Link
                        href={home()}
                        className="flex min-h-11 items-center gap-2.5 rounded-md px-1 font-heading text-base font-semibold tracking-tight text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
                    >
                        <span className="flex size-8 items-center justify-center rounded-md bg-primary text-primary-foreground">
                            <AppLogoIcon className="size-4 fill-current" />
                        </span>
                        <span translate="no">{appName}</span>
                    </Link>

                    <nav
                        aria-label="Navigasi utama"
                        className="hidden items-center gap-1 md:flex"
                    >
                        {showOnlineOrderingNav && onlineOrdering && (
                            <Link
                                href={onlineOrdering.menuUrl}
                                className="inline-flex min-h-11 items-center rounded-md px-3 text-sm font-medium text-emerald-700 transition-colors hover:bg-muted hover:text-emerald-800 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none motion-reduce:transition-none dark:text-emerald-400 dark:hover:text-emerald-300"
                            >
                                Menu
                            </Link>
                        )}
                        {navLinks.map((link) => (
                            <a
                                key={link.href}
                                href={link.href}
                                className="inline-flex min-h-11 items-center rounded-md px-3 text-sm font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none motion-reduce:transition-none"
                            >
                                {link.label}
                            </a>
                        ))}
                    </nav>

                    <div className="flex items-center gap-2">
                        {showOnlineOrderingNav && onlineOrdering && (
                            <OnlineOrderDrawer
                                onlineOrdering={onlineOrdering}
                                taxRateDecimal={
                                    appSettings?.tax?.tax_rate_decimal ?? 0
                                }
                                taxLabel={appSettings?.tax?.tax_label ?? 'PPN'}
                            />
                        )}
                        <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            className="h-11 w-11"
                            onClick={toggleTheme}
                            aria-label="Ubah tema warna"
                        >
                            {resolvedAppearance === 'dark' ? (
                                <Sun className="size-4" aria-hidden="true" />
                            ) : (
                                <Moon className="size-4" aria-hidden="true" />
                            )}
                        </Button>

                        <div className="hidden items-center gap-2 md:flex">
                            {isAuthenticated ? (
                                <Button asChild className="h-11 px-4">
                                    <Link href={dashboard()}>
                                        Buka Dashboard
                                    </Link>
                                </Button>
                            ) : (
                                <>
                                    <Button
                                        asChild
                                        variant="ghost"
                                        className="h-11 px-4"
                                    >
                                        <Link href={login()}>Masuk</Link>
                                    </Button>
                                    {canRegister && (
                                        <Button asChild className="h-11 px-4">
                                            <Link href={register()}>
                                                Daftar Akun
                                            </Link>
                                        </Button>
                                    )}
                                </>
                            )}
                        </div>

                        <Button
                            type="button"
                            variant="outline"
                            className="h-11 gap-2 px-3 md:hidden"
                            onClick={() => setMobileMenuOpen((prev) => !prev)}
                            aria-expanded={mobileMenuOpen}
                            aria-controls="mobile-nav"
                        >
                            {mobileMenuOpen ? (
                                <X className="size-4" aria-hidden="true" />
                            ) : (
                                <Menu className="size-4" aria-hidden="true" />
                            )}
                            <span>
                                {showOnlineOrderingNav ? 'Navigasi' : 'Menu'}
                            </span>
                        </Button>
                    </div>
                </div>

                {mobileMenuOpen && (
                    <nav
                        id="mobile-nav"
                        aria-label="Navigasi seluler"
                        className="border-t border-border bg-background px-4 py-3 md:hidden"
                    >
                        <div className="flex flex-col gap-1">
                            {showOnlineOrderingNav && onlineOrdering && (
                                <>
                                    <Link
                                        href={onlineOrdering.menuUrl}
                                        onClick={() => setMobileMenuOpen(false)}
                                        className="flex min-h-11 items-center rounded-md px-3 text-sm font-semibold text-emerald-700 transition-colors hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none motion-reduce:transition-none dark:text-emerald-400"
                                    >
                                        Menu
                                    </Link>
                                    <Link
                                        href={onlineOrdering.ordersUrl}
                                        onClick={() => setMobileMenuOpen(false)}
                                        className="flex min-h-11 items-center rounded-md px-3 text-sm font-medium text-foreground transition-colors hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none motion-reduce:transition-none"
                                    >
                                        Pesanan Saya
                                    </Link>
                                </>
                            )}
                            {navLinks.map((link) => (
                                <a
                                    key={link.href}
                                    href={link.href}
                                    onClick={() => setMobileMenuOpen(false)}
                                    className="flex min-h-11 items-center rounded-md px-3 text-sm font-medium text-foreground transition-colors hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none motion-reduce:transition-none"
                                >
                                    {link.label}
                                </a>
                            ))}
                        </div>
                        <div className="mt-3 flex flex-col gap-2 border-t border-border pt-3">
                            {isAuthenticated ? (
                                <Button asChild className="h-11 w-full">
                                    <Link href={dashboard()}>
                                        Buka Dashboard
                                    </Link>
                                </Button>
                            ) : (
                                <>
                                    <Button
                                        asChild
                                        variant="outline"
                                        className="h-11 w-full"
                                    >
                                        <Link href={login()}>Masuk</Link>
                                    </Button>
                                    {canRegister && (
                                        <Button asChild className="h-11 w-full">
                                            <Link href={register()}>
                                                Daftar Akun
                                            </Link>
                                        </Button>
                                    )}
                                </>
                            )}
                        </div>
                    </nav>
                )}
            </header>

            <main>
                <HeroSection
                    appName={appName}
                    isAuthenticated={isAuthenticated}
                    onlineOrderingEnabled={onlineOrderingEnabled}
                />
                <OrderFlow />

                <Features />

                <section
                    id="akses"
                    className="scroll-mt-16 border-t border-border bg-muted/35 py-14 md:py-24"
                >
                    <div className="mx-auto max-w-6xl px-4 sm:px-6">
                        <div className="max-w-2xl">
                            <h2 className="font-heading text-2xl font-bold tracking-tight text-balance text-foreground sm:text-4xl">
                                Hak akses sesuai peran tim
                            </h2>
                            <p className="mt-3 text-sm leading-6 text-muted-foreground sm:text-base">
                                Pilih peran di bawah untuk melihat modul dan
                                transisi status pesanan yang diizinkan oleh
                                sistem.
                            </p>
                        </div>

                        <div className="mt-8">
                            <RoleAccessMatrix />
                        </div>
                    </div>
                </section>

                <section className="mx-auto max-w-6xl px-4 py-14 sm:px-6 md:py-20">
                    <div className="flex flex-col items-start justify-between gap-6 rounded-xl border border-border bg-card p-6 sm:p-10 md:flex-row md:items-center">
                        <div>
                            <h2 className="font-heading text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
                                Siap buka kasir hari ini?
                            </h2>
                            <p className="mt-1.5 text-sm leading-6 text-muted-foreground">
                                Masuk ke workspace untuk mulai mencatat pesanan
                                atau periksa laporan penjualan terbaru.
                            </p>
                        </div>
                        <div className="flex w-full flex-col gap-3 sm:w-auto sm:flex-row">
                            {isAuthenticated ? (
                                <Button asChild className="h-11 px-5">
                                    <Link href={dashboard()}>
                                        Buka Dashboard
                                    </Link>
                                </Button>
                            ) : (
                                <>
                                    <Button asChild className="h-11 px-5">
                                        <Link href={login()}>
                                            Masuk ke Kasir
                                        </Link>
                                    </Button>
                                    {canRegister && (
                                        <Button
                                            asChild
                                            variant="outline"
                                            className="h-11 px-5"
                                        >
                                            <Link href={register()}>
                                                Daftar Akun
                                            </Link>
                                        </Button>
                                    )}
                                </>
                            )}
                            <Button
                                asChild
                                variant="ghost"
                                className="h-11 px-4"
                            >
                                <a href="#simulasi">Ulangi Simulasi</a>
                            </Button>
                        </div>
                    </div>
                </section>
            </main>

            <Footer
                appName={appName}
                onlineOrderingEnabled={showOnlineOrderingNav}
                menuUrl={onlineOrdering?.menuUrl}
            />
        </div>
    );
}
