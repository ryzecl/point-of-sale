import { Head, Link, usePage } from '@inertiajs/react';
import { Menu, Moon, Sun, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import AppLogoIcon from '@/components/app-logo-icon';
import InteractivePosDemo from '@/components/landing/interactive-pos-demo';
import RoleAccessMatrix from '@/components/landing/role-access-matrix';
import { Button } from '@/components/ui/button';
import { useAppearance } from '@/hooks/use-appearance';
import { dashboard, home, login, register } from '@/routes';
import type { PublicAppSettings } from '@/types';

const navLinks = [
    { label: 'Simulasi', href: '#simulasi' },
    { label: 'Alur Pesanan', href: '#alur' },
    { label: 'Fitur Utama', href: '#modul' },
    { label: 'Hak Akses', href: '#akses' },
];

const lifecycleSteps = [
    {
        number: '01',
        status: 'Pending',
        colorClass: 'text-amber-300',
        actor: 'Sistem / Midtrans',
        description:
            'Pesanan QRIS atau transfer menunggu pembayaran. Stok langsung dikunci saat pesanan dibuat supaya tidak terjual ganda.',
    },
    {
        number: '02',
        status: 'Settlement',
        colorClass: 'text-emerald-400',
        actor: 'Kasir / Webhook',
        description:
            'Pembayaran tunai langsung lunas. Pesanan transfer berubah lunas otomatis ketika webhook Midtrans masuk.',
    },
    {
        number: '03',
        status: 'Cooked',
        colorClass: 'text-indigo-300',
        actor: 'Koki',
        description:
            'Dapur menandai pesanan selesai disiapkan sehingga kasir tahu meja mana yang siap diantar.',
    },
    {
        number: '04',
        status: 'Served',
        colorClass: 'text-blue-300',
        actor: 'Kasir',
        description:
            'Pesanan sudah diantar ke pelanggan dan tercatat rapi pada laporan penjualan serta export Excel.',
    },
];

const editorialModules = [
    {
        number: '01',
        title: 'Kasir & Integrasi Midtrans Snap',
        description:
            'Filter katalog aktif berdasarkan kategori, harga, atau ketersediaan. PPN 10% dihitung otomatis, pembayaran tunai menampilkan kembalian langsung, dan transaksi non-tunai membuka sesi Midtrans Snap.',
    },
    {
        number: '02',
        title: 'Katalog Menu & Peringatan Stok',
        description:
            'Kelompokkan produk per kategori lengkap dengan foto dan status aktif. Sistem memberi penanda stok menipis (di bawah batas minimum) dan mengunci tombol tambah saat stok mencapai nol.',
    },
    {
        number: '03',
        title: 'Laporan Penjualan & Export Excel (.xlsx)',
        description:
            'Pantau omzet lunas harian, mingguan, bulanan, hingga tahunan beserta komposisi metode bayar dan menu terlaris. Unduh data terfilter langsung ke berkas Excel.',
    },
    {
        number: '04',
        title: 'Struk Thermal Siap Cetak',
        description:
            'Setiap transaksi selesai menghasilkan pratinjau struk thermal berisi kode pesanan, waktu, nama kasir, rincian item, pajak, dan kembalian untuk langsung dicetak dari browser.',
    },
];

type WelcomePageProps = {
    auth: {
        user?: unknown;
    };
    name?: string;
    appSettings?: PublicAppSettings;
};

export default function Welcome({
    canRegister = true,
}: {
    canRegister?: boolean;
}) {
    const { auth, name, appSettings } = usePage<WelcomePageProps>().props;
    const appName = name || 'Point of Sale';
    const isAuthenticated = Boolean(auth.user);
    const onlineOrderingEnabled = Boolean(
        appSettings?.modules?.online_ordering,
    );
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
                            <span>Menu</span>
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
                <section
                    id="simulasi"
                    className="mx-auto max-w-6xl scroll-mt-16 px-4 pt-10 pb-14 sm:px-6 md:pt-14 md:pb-20"
                >
                    <div className="grid gap-8 lg:grid-cols-12 lg:items-end lg:gap-12">
                        <div className="lg:col-span-7">
                            <h1 className="font-heading text-3xl leading-[1.08] font-bold tracking-tight text-balance text-foreground sm:text-5xl lg:text-[3.5rem]">
                                Kasir cepat, antrean dapur rapi, dan stok
                                terjaga dalam satu layar.
                            </h1>
                        </div>

                        <div className="lg:col-span-5">
                            <p className="text-base leading-7 text-pretty text-muted-foreground">
                                Catat pesanan tunai maupun QRIS/Transfer lewat
                                Midtrans, hitung PPN 10% otomatis, cetak struk
                                thermal, dan pantau stok tanpa membuka banyak
                                aplikasi.
                            </p>
                            <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:items-center">
                                {isAuthenticated ? (
                                    <Button asChild className="h-11 px-5">
                                        <Link href={dashboard()}>
                                            Buka Dashboard
                                        </Link>
                                    </Button>
                                ) : (
                                    <Button asChild className="h-11 px-5">
                                        <Link href={login()}>
                                            Masuk ke Kasir
                                        </Link>
                                    </Button>
                                )}
                                <Button
                                    asChild
                                    variant="outline"
                                    className="h-11 px-5"
                                >
                                    <a href="#alur">Lihat Alur Pesanan</a>
                                </Button>
                                {onlineOrderingEnabled && (
                                    <Button
                                        asChild
                                        className="h-11 bg-emerald-700 px-5 text-white hover:bg-emerald-800 dark:bg-emerald-700 dark:hover:bg-emerald-600"
                                    >
                                        <Link href="/menu">
                                            Pesan Menu Online
                                        </Link>
                                    </Button>
                                )}
                            </div>
                        </div>
                    </div>

                    <div className="mt-10 md:mt-12">
                        <InteractivePosDemo appName={appName} />
                    </div>
                </section>

                <section
                    id="alur"
                    className="scroll-mt-16 bg-zinc-950 py-14 text-zinc-50 md:py-24 dark:border-y dark:border-zinc-800 dark:bg-zinc-900"
                >
                    <div className="mx-auto max-w-6xl px-4 sm:px-6">
                        <div className="grid gap-6 lg:grid-cols-12 lg:items-end">
                            <div className="lg:col-span-7">
                                <h2 className="font-heading text-2xl font-bold tracking-tight text-balance text-zinc-50 sm:text-4xl">
                                    Alur pesanan terkunci dari pembayaran sampai
                                    diantar ke meja
                                </h2>
                            </div>
                            <div className="lg:col-span-5">
                                <p className="text-sm leading-6 text-zinc-300 sm:text-base">
                                    Saat pesanan dibuat, baris produk dikunci
                                    secara atomik supaya dua kasir tidak menjual
                                    stok terakhir bersamaan.
                                </p>
                            </div>
                        </div>

                        <ol className="mt-10 grid divide-y divide-zinc-800 border-y border-zinc-800 sm:grid-cols-2 sm:divide-y-0 lg:grid-cols-4 lg:divide-x">
                            {lifecycleSteps.map((step) => (
                                <li
                                    key={step.number}
                                    className="flex flex-col gap-3 py-6 sm:px-5 lg:py-8 lg:first:pl-0 lg:last:pr-0"
                                >
                                    <div className="flex items-baseline justify-between gap-2">
                                        <span className="font-mono text-xs text-zinc-400 tabular-nums">
                                            {step.number}
                                        </span>
                                        <span
                                            className={`font-mono text-xs font-semibold ${step.colorClass}`}
                                        >
                                            {step.status}
                                        </span>
                                    </div>
                                    <h3 className="font-heading text-lg font-semibold text-zinc-50">
                                        {step.actor}
                                    </h3>
                                    <p className="text-sm leading-6 text-zinc-300">
                                        {step.description}
                                    </p>
                                </li>
                            ))}
                        </ol>

                        <div className="mt-6 flex flex-col gap-2 text-sm text-zinc-300 sm:flex-row sm:items-center sm:justify-between">
                            <p>
                                <span className="font-mono text-xs font-semibold text-red-300">
                                    Cancel / Expire:
                                </span>{' '}
                                pesanan pending yang dibatalkan atau kedaluwarsa
                                otomatis mengembalikan stok ke katalog.
                            </p>
                            <p className="shrink-0 font-mono text-xs text-zinc-400">
                                Webhook Midtrans bersifat idempoten
                            </p>
                        </div>
                    </div>
                </section>

                <section
                    id="modul"
                    className="mx-auto max-w-6xl scroll-mt-16 px-4 py-14 sm:px-6 md:py-24"
                >
                    <div className="grid gap-10 lg:grid-cols-12 lg:gap-12">
                        <div className="lg:sticky lg:top-24 lg:col-span-5 lg:self-start">
                            <h2 className="font-heading text-2xl font-bold tracking-tight text-balance text-foreground sm:text-4xl">
                                Dirancang mengikuti pekerjaan harian di toko
                            </h2>
                            <p className="mt-3 text-sm leading-6 text-pretty text-muted-foreground sm:text-base">
                                Setiap bagian terhubung ke data produk, stok,
                                dan transaksi yang sama. Tidak ada modul hiasan
                                yang terpisah dari meja kasir.
                            </p>
                        </div>

                        <div className="lg:col-span-7">
                            <ol className="divide-y divide-border border-y border-border">
                                {editorialModules.map((mod) => (
                                    <li
                                        key={mod.number}
                                        className="grid gap-3 py-7 sm:grid-cols-12 sm:gap-4"
                                    >
                                        <span className="font-mono text-sm font-semibold text-muted-foreground tabular-nums sm:col-span-2">
                                            {mod.number}
                                        </span>
                                        <div className="sm:col-span-10">
                                            <h3 className="font-heading text-xl font-semibold tracking-tight text-foreground">
                                                {mod.title}
                                            </h3>
                                            <p className="mt-2 text-sm leading-6 text-muted-foreground sm:text-base">
                                                {mod.description}
                                            </p>
                                        </div>
                                    </li>
                                ))}
                            </ol>
                        </div>
                    </div>
                </section>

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

            <footer className="border-t border-border bg-background py-8">
                <div className="mx-auto flex max-w-6xl flex-col gap-4 px-4 text-sm text-muted-foreground sm:px-6 md:flex-row md:items-center md:justify-between">
                    <div className="flex items-center gap-2 font-medium text-foreground">
                        <span className="flex size-7 items-center justify-center rounded-md bg-primary text-primary-foreground">
                            <AppLogoIcon className="size-3.5 fill-current" />
                        </span>
                        <span translate="no">{appName}</span>
                    </div>
                    <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
                        <a
                            href="#simulasi"
                            className="inline-flex min-h-11 items-center transition-colors hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none motion-reduce:transition-none"
                        >
                            Simulasi
                        </a>
                        <a
                            href="#alur"
                            className="inline-flex min-h-11 items-center transition-colors hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none motion-reduce:transition-none"
                        >
                            Alur Pesanan
                        </a>
                        <a
                            href="#modul"
                            className="inline-flex min-h-11 items-center transition-colors hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none motion-reduce:transition-none"
                        >
                            Fitur Utama
                        </a>
                        <a
                            href="#akses"
                            className="inline-flex min-h-11 items-center transition-colors hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none motion-reduce:transition-none"
                        >
                            Hak Akses
                        </a>
                        <Link
                            href={login()}
                            className="inline-flex min-h-11 items-center transition-colors hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none motion-reduce:transition-none"
                        >
                            Masuk
                        </Link>
                    </div>
                </div>
            </footer>
        </div>
    );
}
