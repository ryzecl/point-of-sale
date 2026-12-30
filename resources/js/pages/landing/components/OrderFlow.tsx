const lifecycleSteps = [
    {
        number: '01',
        status: 'Menunggu bayar',
        actor: 'Sistem / Midtrans',
        description:
            'Pesanan non-tunai dimulai dengan status pending sambil menunggu konfirmasi. Stok langsung ditahan agar item yang sama tidak terjual melebihi sisa.',
    },
    {
        number: '02',
        status: 'Lunas',
        actor: 'Kasir / Webhook',
        description:
            'Kasir mencatat pembayaran tunai ke laci shift aktif, atau sistem memvalidasi webhook pembayaran dari penyedia yang diaktifkan.',
    },
    {
        number: '03',
        status: 'Siap disajikan',
        actor: 'Tim Dapur',
        description:
            'Bila alur dapur aktif, koki menandai pesanan selesai dibuat supaya kasir tahu pesanan mana yang siap diantar ke meja.',
    },
    {
        number: '04',
        status: 'Selesai',
        actor: 'Kasir',
        description:
            'Pesanan ditandai sudah disajikan dan tersimpan di riwayat transaksi serta rekap laporan penjualan toko.',
    },
];

export default function OrderFlow() {
    return (
        <section
            id="alur"
            className="scroll-mt-[72px] bg-[var(--sq-canvas)] py-14 sm:py-20 lg:py-24"
        >
            <div className="mx-auto max-w-[1200px] px-4 sm:px-6 lg:px-10">
                <div className="grid gap-6 lg:grid-cols-12 lg:items-end">
                    <div className="lg:col-span-7">
                        <p className="sq-eyebrow">Alur Pesanan</p>
                        <h2 className="mt-4 font-editorial text-[clamp(2.25rem,3.8vw,3rem)] leading-[1.08] font-normal tracking-[-0.025em] text-balance text-[var(--sq-ink)]">
                            Kasir dan dapur membaca status yang sama.
                        </h2>
                    </div>
                    <p className="text-base leading-6 text-pretty text-[var(--sq-ink-muted)] lg:col-span-5">
                        Setiap tahap mencatat siapa yang bertindak dan bagaimana
                        dampaknya ke stok barang serta kas laci.
                    </p>
                </div>

                <ol className="mt-12 grid gap-8 sm:grid-cols-2 lg:grid-cols-4">
                    {lifecycleSteps.map((step) => (
                        <li
                            key={step.number}
                            className="flex flex-col gap-3 border-t-2 border-[var(--sq-ink)] pt-5"
                        >
                            <div className="flex items-center justify-between gap-2">
                                <span className="font-public-mono text-xs font-medium text-[var(--sq-ink-eyebrow)] tabular-nums">
                                    {step.number}
                                </span>
                                <span className="rounded-full bg-[var(--sq-cream)] px-3 py-1 text-xs font-medium text-[var(--sq-ink)]">
                                    {step.status}
                                </span>
                            </div>
                            <h3 className="mt-1 text-lg font-medium tracking-[-0.01em] text-[var(--sq-ink)]">
                                {step.actor}
                            </h3>
                            <p className="text-sm leading-6 text-[var(--sq-ink-muted)] sm:text-[15px]">
                                {step.description}
                            </p>
                        </li>
                    ))}
                </ol>

                <div className="mt-10 flex flex-col gap-2 rounded-[20px] bg-[var(--sq-cream)] px-5 py-4 text-sm text-[var(--sq-ink)] sm:flex-row sm:items-center sm:justify-between">
                    <p className="leading-6">
                        <span className="font-public-mono text-xs font-medium text-[var(--sq-critical)]">
                            Batal / Kedaluwarsa:
                        </span>{' '}
                        pesanan pending yang dibatalkan atau melewati batas
                        waktu otomatis mengembalikan stok ke katalog.
                    </p>
                    <p className="shrink-0 font-public-mono text-xs text-[var(--sq-ink-muted)]">
                        Webhook diproses idempoten
                    </p>
                </div>
            </div>
        </section>
    );
}
