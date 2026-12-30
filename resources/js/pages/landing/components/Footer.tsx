import { Link } from '@inertiajs/react';
import AppLogoIcon from '@/components/app-logo-icon';
import { login } from '@/routes';

export default function Footer({
    appName,
    onlineOrderingEnabled = false,
    menuUrl = '/menu',
}: {
    appName: string;
    onlineOrderingEnabled?: boolean;
    menuUrl?: string;
}) {
    return (
        <footer className="border-t border-border bg-background py-8">
            <div className="mx-auto flex max-w-6xl flex-col gap-4 px-4 text-sm text-muted-foreground sm:px-6 md:flex-row md:items-center md:justify-between">
                <div className="flex items-center gap-2 font-medium text-foreground">
                    <span className="flex size-7 items-center justify-center rounded-md bg-primary text-primary-foreground">
                        <AppLogoIcon className="size-3.5 fill-current" />
                    </span>
                    <span translate="no">{appName}</span>
                </div>
                <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
                    {onlineOrderingEnabled && (
                        <Link
                            href={menuUrl}
                            className="inline-flex min-h-11 items-center transition-colors hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none motion-reduce:transition-none"
                        >
                            Menu
                        </Link>
                    )}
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
    );
}
