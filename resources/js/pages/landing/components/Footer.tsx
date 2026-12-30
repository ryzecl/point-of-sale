import { Link } from '@inertiajs/react';
import AppLogoIcon from '@/components/app-logo-icon';
import { dashboard, login } from '@/routes';

export default function Footer({
    appName,
    isAuthenticated = false,
    onlineOrderingEnabled = false,
    menuUrl = '/menu',
    ordersUrl = '/my-orders',
    storeAddress,
    storePhone,
}: {
    appName: string;
    isAuthenticated?: boolean;
    onlineOrderingEnabled?: boolean;
    menuUrl?: string;
    ordersUrl?: string;
    storeAddress?: string;
    storePhone?: string;
}) {
    const cleanAddress = storeAddress?.trim();
    const cleanPhone = storePhone?.trim();

    return (
        <footer className="border-t border-[#262626] bg-black py-12 text-white md:py-16">
            <div className="mx-auto grid max-w-[1200px] gap-10 px-4 sm:px-6 md:grid-cols-12 lg:px-10">
                <div className="space-y-3 md:col-span-6">
                    <div className="flex items-center gap-2.5 text-base font-medium text-white">
                        <span className="flex size-8 items-center justify-center rounded-[4px] bg-white text-black">
                            <AppLogoIcon
                                className="size-4 fill-current"
                                aria-hidden="true"
                            />
                        </span>
                        <span translate="no">{appName}</span>
                    </div>
                    {(cleanAddress || cleanPhone) && (
                        <div className="space-y-1 text-sm leading-6 text-[#b3b3b3]">
                            {cleanAddress && <p>{cleanAddress}</p>}
                            {cleanPhone && (
                                <p className="font-public-mono text-xs tabular-nums">
                                    {cleanPhone}
                                </p>
                            )}
                        </div>
                    )}
                </div>

                <div className="grid grid-cols-2 gap-8 md:col-span-6">
                    <div>
                        <p className="font-public-mono text-xs font-medium tracking-[0.12em] text-[#b3b3b3] uppercase">
                            Halaman
                        </p>
                        <ul className="mt-3 space-y-1 text-sm">
                            <li>
                                <a
                                    href="#simulasi"
                                    className="inline-flex min-h-11 items-center text-white transition-colors hover:text-[#4a95ff] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#4a95ff] motion-reduce:transition-none"
                                >
                                    Simulasi
                                </a>
                            </li>
                            <li>
                                <a
                                    href="#kemampuan"
                                    className="inline-flex min-h-11 items-center text-white transition-colors hover:text-[#4a95ff] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#4a95ff] motion-reduce:transition-none"
                                >
                                    Kemampuan
                                </a>
                            </li>
                            <li>
                                <a
                                    href="#alur"
                                    className="inline-flex min-h-11 items-center text-white transition-colors hover:text-[#4a95ff] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#4a95ff] motion-reduce:transition-none"
                                >
                                    Alur Pesanan
                                </a>
                            </li>
                            <li>
                                <a
                                    href="#akses"
                                    className="inline-flex min-h-11 items-center text-white transition-colors hover:text-[#4a95ff] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#4a95ff] motion-reduce:transition-none"
                                >
                                    Peran Tim
                                </a>
                            </li>
                        </ul>
                    </div>

                    <div>
                        <p className="font-public-mono text-xs font-medium tracking-[0.12em] text-[#b3b3b3] uppercase">
                            Akses
                        </p>
                        <ul className="mt-3 space-y-1 text-sm">
                            {onlineOrderingEnabled && (
                                <>
                                    <li>
                                        <Link
                                            href={menuUrl}
                                            className="inline-flex min-h-11 items-center text-white transition-colors hover:text-[#4a95ff] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#4a95ff] motion-reduce:transition-none"
                                        >
                                            Menu Toko
                                        </Link>
                                    </li>
                                    <li>
                                        <Link
                                            href={ordersUrl}
                                            className="inline-flex min-h-11 items-center text-white transition-colors hover:text-[#4a95ff] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#4a95ff] motion-reduce:transition-none"
                                        >
                                            Pesanan Saya
                                        </Link>
                                    </li>
                                </>
                            )}
                            <li>
                                <Link
                                    href={
                                        isAuthenticated ? dashboard() : login()
                                    }
                                    className="inline-flex min-h-11 items-center text-white transition-colors hover:text-[#4a95ff] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#4a95ff] motion-reduce:transition-none"
                                >
                                    {isAuthenticated
                                        ? 'Buka Dashboard'
                                        : 'Masuk Staf'}
                                </Link>
                            </li>
                        </ul>
                    </div>
                </div>
            </div>
        </footer>
    );
}
