import { Link } from '@inertiajs/react';
import { dashboard, login } from '@/routes';
import InteractivePosDemo from './InteractivePosDemo';

export default function HeroSection({
    appName,
    isAuthenticated,
    onlineOrderingEnabled,
    menuUrl,
}: {
    appName: string;
    isAuthenticated: boolean;
    onlineOrderingEnabled: boolean;
    menuUrl: string;
}) {
    return (
        <section>
            <div className="bg-black text-white">
                <div className="mx-auto grid max-w-[1200px] gap-10 px-4 py-14 sm:px-6 sm:py-20 lg:grid-cols-12 lg:items-end lg:gap-12 lg:px-10 lg:py-24">
                    <div className="lg:col-span-7">
                        <p className="font-public-mono text-xs font-medium tracking-[0.12em] text-[#b3b3b3] uppercase sm:text-[13px]">
                            Kasir, Dapur, dan Pesanan Online
                        </p>
                        <h1 className="mt-5 max-w-3xl font-editorial text-[clamp(2.5rem,6vw,4.5rem)] leading-[1.02] font-normal tracking-[-0.04em] text-balance text-white">
                            Satu meja kerja untuk jualan, stok, dan tutup kas.
                        </h1>
                    </div>

                    <div className="lg:col-span-5">
                        <p className="max-w-xl text-base leading-7 text-pretty text-[#d4d4d4] sm:text-lg">
                            Layani pelanggan di kasir maupun lewat QR meja,
                            pantau antrean dapur, jaga jumlah stok, dan cocokkan
                            uang laci saat shift ditutup.
                        </p>
                        <div className="mt-7 flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center">
                            {isAuthenticated ? (
                                <Link
                                    href={dashboard()}
                                    className="sq-btn-on-dark"
                                >
                                    Buka Dashboard
                                </Link>
                            ) : (
                                <Link href={login()} className="sq-btn-on-dark">
                                    Masuk ke Kasir
                                </Link>
                            )}
                            <a
                                href="#simulasi"
                                className="sq-btn-outline-on-dark"
                            >
                                Coba Simulasi
                            </a>
                            {onlineOrderingEnabled && (
                                <Link
                                    href={menuUrl}
                                    className="inline-flex min-h-11 items-center justify-center rounded-full border border-[#4a95ff] bg-transparent px-5 py-2.5 text-[15px] font-medium text-[#4a95ff] transition-colors hover:bg-[#4a95ff]/10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#4a95ff] active:translate-y-px motion-reduce:transition-none"
                                >
                                    Buka Menu Toko
                                </Link>
                            )}
                        </div>
                    </div>
                </div>
            </div>

            <div
                id="simulasi"
                className="scroll-mt-[72px] bg-[var(--sq-canvas)] py-10 sm:py-14 lg:py-16"
            >
                <div className="mx-auto max-w-[1200px] px-4 sm:px-6 lg:px-10">
                    <InteractivePosDemo appName={appName} />
                </div>
            </div>
        </section>
    );
}
