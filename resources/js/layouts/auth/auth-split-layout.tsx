import { Link, usePage } from '@inertiajs/react';
import { Moon, Sun } from 'lucide-react';
import AppLogoIcon from '@/components/app-logo-icon';
import { useAppearance } from '@/hooks/use-appearance';
import { home } from '@/routes';
import type { AuthLayoutProps, PublicAppSettings } from '@/types';

export default function AuthSplitLayout({
    children,
    title,
    description,
}: AuthLayoutProps) {
    const { name, appSettings } = usePage<{
        name?: string;
        appSettings?: PublicAppSettings;
    }>().props;
    const storeName = appSettings?.store?.name ?? name ?? 'Point of Sale';
    const onlineOrderingEnabled = Boolean(
        appSettings?.modules?.online_ordering,
    );
    const { resolvedAppearance, updateAppearance } = useAppearance();

    return (
        <div className="public-square relative grid min-h-dvh bg-[var(--sq-canvas)] font-public-sans text-[var(--sq-ink)] lg:grid-cols-2">
            <aside className="hidden flex-col justify-between bg-black p-12 text-white lg:flex">
                <Link
                    href={home()}
                    className="inline-flex min-h-11 w-fit items-center gap-2.5 rounded-full pr-2 text-base font-medium text-white transition-colors hover:text-[#4a95ff] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#4a95ff] motion-reduce:transition-none"
                >
                    <span className="flex size-8 items-center justify-center rounded-[4px] bg-white text-black">
                        <AppLogoIcon
                            className="size-4 fill-current"
                            aria-hidden="true"
                        />
                    </span>
                    <span translate="no">{storeName}</span>
                </Link>

                <div className="max-w-lg space-y-5">
                    <p className="font-public-mono text-xs font-medium tracking-[0.12em] text-[#b3b3b3] uppercase">
                        Akses Operasional
                    </p>
                    <p className="font-editorial text-[clamp(2.25rem,3.6vw,3.25rem)] leading-[1.06] font-normal tracking-[-0.03em] text-balance text-white">
                        Kelola meja kasir, dapur, dan stok dari satu sistem.
                    </p>
                    <p className="text-base leading-7 text-[#d4d4d4]">
                        Masuk menggunakan akun staf yang diberikan oleh
                        pengelola toko untuk membuka transaksi, memantau
                        antrean, atau menutup shift kas.
                    </p>
                </div>

                <div className="flex flex-wrap items-center gap-5 text-sm">
                    <Link
                        href={home()}
                        className="inline-flex min-h-11 items-center text-white transition-colors hover:text-[#4a95ff] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#4a95ff] motion-reduce:transition-none"
                    >
                        Kembali ke Beranda
                    </Link>
                    {onlineOrderingEnabled && (
                        <Link
                            href="/menu"
                            className="inline-flex min-h-11 items-center text-[#b3b3b3] transition-colors hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#4a95ff] motion-reduce:transition-none"
                        >
                            Buka Menu Toko
                        </Link>
                    )}
                </div>
            </aside>

            <div className="flex min-h-dvh flex-col px-5 py-6 sm:px-8 lg:px-12">
                <div className="flex items-center justify-between gap-4">
                    <Link
                        href={home()}
                        className="inline-flex min-h-11 items-center gap-2.5 rounded-full pr-2 text-sm font-medium text-[var(--sq-ink)] transition-colors hover:text-[var(--sq-blue)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--sq-blue)] lg:invisible"
                    >
                        <span className="flex size-8 items-center justify-center rounded-[4px] bg-[var(--sq-ink)] text-[var(--sq-canvas)]">
                            <AppLogoIcon
                                className="size-4 fill-current"
                                aria-hidden="true"
                            />
                        </span>
                        <span translate="no">{storeName}</span>
                    </Link>

                    <button
                        type="button"
                        onClick={() =>
                            updateAppearance(
                                resolvedAppearance === 'dark'
                                    ? 'light'
                                    : 'dark',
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

                <main className="mx-auto flex w-full max-w-[400px] flex-1 flex-col justify-center py-8">
                    <div className="mb-8 space-y-2.5 text-left">
                        <h1 className="font-editorial text-[clamp(2rem,3.2vw,2.5rem)] leading-[1.1] font-normal tracking-[-0.025em] text-[var(--sq-ink)]">
                            {title}
                        </h1>
                        <p className="text-sm leading-6 text-pretty text-[var(--sq-ink-muted)]">
                            {description}
                        </p>
                    </div>
                    {children}
                </main>
            </div>
        </div>
    );
}
