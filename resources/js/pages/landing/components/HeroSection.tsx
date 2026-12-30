import { Link } from '@inertiajs/react';
import { Button } from '@/components/ui/button';
import { dashboard, login } from '@/routes';
import InteractivePosDemo from './InteractivePosDemo';

export default function HeroSection({
    appName,
    isAuthenticated,
    onlineOrderingEnabled,
}: {
    appName: string;
    isAuthenticated: boolean;
    onlineOrderingEnabled: boolean;
}) {
    return (
        <section
            id="simulasi"
            className="mx-auto max-w-6xl scroll-mt-16 px-4 pt-10 pb-14 sm:px-6 md:pt-14 md:pb-20"
        >
            <div className="grid gap-8 lg:grid-cols-12 lg:items-end lg:gap-12">
                <div className="lg:col-span-7">
                    <h1 className="font-heading text-3xl leading-[1.08] font-bold tracking-tight text-balance text-foreground sm:text-5xl lg:text-[3.5rem]">
                        Kasir cepat, antrean dapur rapi, dan stok terjaga dalam
                        satu layar.
                    </h1>
                </div>

                <div className="lg:col-span-5">
                    <p className="text-base leading-7 text-pretty text-muted-foreground">
                        Catat pesanan tunai maupun QRIS/Transfer lewat Midtrans,
                        hitung pajak otomatis, cetak struk thermal, dan pantau
                        stok tanpa membuka banyak aplikasi.
                    </p>
                    <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center">
                        {isAuthenticated ? (
                            <Button asChild className="h-11 px-5">
                                <Link href={dashboard()}>Buka Dashboard</Link>
                            </Button>
                        ) : (
                            <Button asChild className="h-11 px-5">
                                <Link href={login()}>Masuk ke Kasir</Link>
                            </Button>
                        )}
                        <Button asChild variant="outline" className="h-11 px-5">
                            <a href="#alur">Lihat Alur Pesanan</a>
                        </Button>
                        {onlineOrderingEnabled && (
                            <Button
                                asChild
                                className="h-11 bg-emerald-700 px-5 text-white hover:bg-emerald-800 dark:bg-emerald-700 dark:hover:bg-emerald-800"
                            >
                                <Link href="/menu">Pesan Menu Online</Link>
                            </Button>
                        )}
                    </div>
                </div>
            </div>

            <div className="mt-10 md:mt-12">
                <InteractivePosDemo appName={appName} />
            </div>
        </section>
    );
}
