import { Head, Link, usePage } from '@inertiajs/react';
import { Menu, Moon, Sun, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import AppLogoIcon from '@/components/app-logo-icon';
import { useAppearance } from '@/hooks/use-appearance';
import { dashboard, home, login } from '@/routes';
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
    { label: 'Kemampuan', href: '#kemampuan' },
    { label: 'Alur Pesanan', href: '#alur' },
    { label: 'Peran Tim', href: '#akses' },
];

type WelcomePageProps = {
    auth: {
        user?: unknown;
    };
    name?: string;
    appSettings?: PublicAppSettings;
    onlineOrdering?: LandingOnlineOrderingProps;
};

export default function Welcome() {
    const { auth, name, appSettings, onlineOrdering } =
        usePage<WelcomePageProps>().props;
    const appName = appSettings?.store?.name || name || 'Point of Sale';
    const isAuthenticated = Boolean(auth.user);
    const onlineOrderingEnabled = Boolean(
        appSettings?.modules?.online_ordering,
    );
    const showOnlineOrderingNav =
        onlineOrderingEnabled && Boolean(onlineOrdering);
    const menuUrl = onlineOrdering?.menuUrl ?? '/menu';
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
        <div className="public-square min-h-screen bg-[var(--sq-canvas)] font-public-sans text-[var(--sq-ink)]">
            <Head title={`${appName} | Kasir, Dapur, dan Tutup Kas`} />

            <header className="sticky top-0 z-50 border-b border-[var(--sq-hairline)] bg-[var(--sq-canvas)]">
                <div className="mx-auto flex h-[72px] max-w-[1200px] items-center justify-between gap-4 px-4 sm:px-6 lg:px-10">
                    <Link
                        href={home()}
                        className="flex min-h-11 min-w-0 items-center gap-2.5 rounded-full pr-2 text-base font-medium tracking-tight text-[var(--sq-ink)] transition-colors hover:text-[var(--sq-blue)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--sq-blue)] motion-reduce:transition-none"
                    >
                        <span className="flex size-8 shrink-0 items-center justify-center rounded-[4px] bg-[var(--sq-ink)] text-[var(--sq-canvas)]">
                            <AppLogoIcon
                                className="size-4 fill-current"
                                aria-hidden="true"
                            />
                        </span>
                        <span translate="no" className="truncate">
                            {appName}
                        </span>
                    </Link>

                    <nav
                        aria-label="Navigasi utama"
                        className="hidden items-center gap-1 lg:flex"
                    >
                        {showOnlineOrderingNav && onlineOrdering && (
                            <Link
                                href={onlineOrdering.menuUrl}
                                className="inline-flex min-h-11 items-center rounded-full px-4 text-[15px] font-medium text-[var(--sq-blue)] transition-colors hover:bg-[var(--sq-cream)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--sq-blue)] motion-reduce:transition-none"
                            >
                                Menu
                            </Link>
                        )}
                        {navLinks.map((link) => (
                            <a
                                key={link.href}
                                href={link.href}
                                className="inline-flex min-h-11 items-center rounded-full px-4 text-[15px] font-medium text-[var(--sq-ink)] transition-colors hover:bg-[var(--sq-cream)] hover:text-[var(--sq-blue)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--sq-blue)] motion-reduce:transition-none"
                            >
                                {link.label}
                            </a>
                        ))}
                    </nav>

                    <div className="flex shrink-0 items-center gap-2">
                        {showOnlineOrderingNav && onlineOrdering && (
                            <OnlineOrderDrawer
                                onlineOrdering={onlineOrdering}
                                taxRateDecimal={
                                    appSettings?.tax?.tax_rate_decimal ?? 0
                                }
                                taxLabel={appSettings?.tax?.tax_label ?? 'PPN'}
                            />
                        )}

                        <button
                            type="button"
                            onClick={toggleTheme}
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

                        <div className="hidden items-center lg:flex">
                            {isAuthenticated ? (
                                <Link
                                    href={dashboard()}
                                    className="sq-btn-primary"
                                >
                                    Buka Dashboard
                                </Link>
                            ) : (
                                <Link href={login()} className="sq-btn-primary">
                                    Masuk
                                </Link>
                            )}
                        </div>

                        <button
                            type="button"
                            onClick={() => setMobileMenuOpen((prev) => !prev)}
                            aria-expanded={mobileMenuOpen}
                            aria-controls="mobile-nav"
                            className="inline-flex min-h-11 items-center gap-2 rounded-full border border-[var(--sq-control-border)] bg-[var(--sq-canvas)] px-4 text-sm font-medium text-[var(--sq-ink)] transition-colors hover:border-[var(--sq-ink)] hover:bg-[var(--sq-cream)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--sq-blue)] motion-reduce:transition-none lg:hidden"
                        >
                            {mobileMenuOpen ? (
                                <X className="size-4" aria-hidden="true" />
                            ) : (
                                <Menu className="size-4" aria-hidden="true" />
                            )}
                            <span>
                                {showOnlineOrderingNav ? 'Navigasi' : 'Menu'}
                            </span>
                        </button>
                    </div>
                </div>

                {mobileMenuOpen && (
                    <nav
                        id="mobile-nav"
                        aria-label="Navigasi seluler"
                        className="border-t border-[var(--sq-hairline)] bg-[var(--sq-canvas)] px-4 py-4 sm:px-6 lg:hidden"
                    >
                        <div className="mx-auto flex max-w-[1200px] flex-col gap-1">
                            {showOnlineOrderingNav && onlineOrdering && (
                                <>
                                    <Link
                                        href={onlineOrdering.menuUrl}
                                        onClick={() => setMobileMenuOpen(false)}
                                        className="flex min-h-11 items-center rounded-full px-4 text-[15px] font-medium text-[var(--sq-blue)] transition-colors hover:bg-[var(--sq-cream)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--sq-blue)] motion-reduce:transition-none"
                                    >
                                        Menu
                                    </Link>
                                    <Link
                                        href={onlineOrdering.ordersUrl}
                                        onClick={() => setMobileMenuOpen(false)}
                                        className="flex min-h-11 items-center rounded-full px-4 text-[15px] font-medium text-[var(--sq-ink)] transition-colors hover:bg-[var(--sq-cream)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--sq-blue)] motion-reduce:transition-none"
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
                                    className="flex min-h-11 items-center rounded-full px-4 text-[15px] font-medium text-[var(--sq-ink)] transition-colors hover:bg-[var(--sq-cream)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--sq-blue)] motion-reduce:transition-none"
                                >
                                    {link.label}
                                </a>
                            ))}
                        </div>
                        <div className="mx-auto mt-3 max-w-[1200px] border-t border-[var(--sq-hairline)] pt-3">
                            {isAuthenticated ? (
                                <Link
                                    href={dashboard()}
                                    className="sq-btn-primary w-full"
                                >
                                    Buka Dashboard
                                </Link>
                            ) : (
                                <Link
                                    href={login()}
                                    className="sq-btn-primary w-full"
                                >
                                    Masuk ke Kasir
                                </Link>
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
                    menuUrl={menuUrl}
                />

                <Features onlineOrderingEnabled={onlineOrderingEnabled} />

                <OrderFlow />

                <section
                    id="akses"
                    className="scroll-mt-[72px] bg-[var(--sq-cream)] py-14 sm:py-20 lg:py-24"
                >
                    <div className="mx-auto max-w-[1200px] px-4 sm:px-6 lg:px-10">
                        <div className="max-w-2xl">
                            <p className="sq-eyebrow">Hak Akses Tim</p>
                            <h2 className="mt-4 font-editorial text-[clamp(2.25rem,3.8vw,3rem)] leading-[1.08] font-normal tracking-[-0.025em] text-balance text-[var(--sq-ink)]">
                                Tiap peran hanya melihat yang perlu dikerjakan.
                            </h2>
                            <p className="mt-4 text-base leading-6 text-pretty text-[var(--sq-ink-muted)]">
                                Bawaan hak akses mengikuti peran utama. Bila
                                perlu, pengelola dapat memberi izin tambahan
                                atau mencabut izin tertentu per akun staf.
                            </p>
                        </div>

                        <div className="mt-10">
                            <RoleAccessMatrix />
                        </div>
                    </div>
                </section>

                <section className="bg-[var(--sq-canvas)] py-14 sm:py-20 lg:py-24">
                    <div className="mx-auto max-w-[1200px] px-4 sm:px-6 lg:px-10">
                        <div className="rounded-[28px] bg-black p-8 text-white sm:rounded-[36px] sm:p-12 lg:rounded-[50px] lg:p-16">
                            <div className="flex flex-col items-start justify-between gap-8 lg:flex-row lg:items-end">
                                <div className="max-w-2xl">
                                    <p className="font-public-mono text-xs font-medium tracking-[0.12em] text-[#b3b3b3] uppercase sm:text-[13px]">
                                        Mulai dari Meja Kasir
                                    </p>
                                    <h2 className="mt-4 font-editorial text-[clamp(2.25rem,4vw,3.25rem)] leading-[1.06] font-normal tracking-[-0.03em] text-balance text-white">
                                        Coba alurnya dulu, lalu masuk saat siap.
                                    </h2>
                                    <p className="mt-4 max-w-xl text-base leading-6 text-[#d4d4d4]">
                                        Uji hitung pajak, kembalian, dan antrean
                                        dapur di simulasi lokal. Masuk dengan
                                        akun staf untuk membuka kasir toko yang
                                        aktif.
                                    </p>
                                </div>
                                <div className="flex w-full flex-col gap-3 sm:w-auto sm:flex-row sm:flex-wrap">
                                    {isAuthenticated ? (
                                        <Link
                                            href={dashboard()}
                                            className="sq-btn-on-dark"
                                        >
                                            Buka Dashboard
                                        </Link>
                                    ) : (
                                        <Link
                                            href={login()}
                                            className="sq-btn-on-dark"
                                        >
                                            Masuk ke Kasir
                                        </Link>
                                    )}
                                    <a
                                        href="#simulasi"
                                        className="sq-btn-outline-on-dark"
                                    >
                                        Ulangi Simulasi
                                    </a>
                                </div>
                            </div>
                        </div>
                    </div>
                </section>
            </main>

            <Footer
                appName={appName}
                isAuthenticated={isAuthenticated}
                onlineOrderingEnabled={showOnlineOrderingNav}
                menuUrl={onlineOrdering?.menuUrl}
                ordersUrl={onlineOrdering?.ordersUrl}
                storeAddress={appSettings?.store?.address}
                storePhone={appSettings?.store?.phone}
            />
        </div>
    );
}
