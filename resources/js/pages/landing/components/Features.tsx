const featuredCapabilities = [
    {
        number: '01',
        title: 'Meja kasir dan pembayaran',
        description:
            'Pilih menu dari katalog, hitung pajak sesuai aturan toko, dan lihat kembalian tunai langsung. Metode non-tunai mengikuti pengaturan aktif seperti Midtrans Snap atau QRIS manual, lengkap dengan dukungan kode kupon diskon.',
    },
    {
        number: '02',
        title: 'Stok dan tutup shift kas',
        description:
            'Stok dikunci dan berkurang saat pesanan dibuat, lalu dikembalikan bila pesanan dibatalkan atau kedaluwarsa. Di akhir shift, bandingkan saldo kas yang seharusnya dengan uang fisik di laci beserta catatan selisihnya.',
    },
];

const operationalLedger = [
    {
        number: '03',
        title: 'Laporan penjualan dan ekspor Excel',
        description:
            'Tinjau transaksi lunas per hari, minggu, bulan, atau tahun, cek porsi metode pembayaran dan menu terlaris, lalu unduh data terfilter ke file Excel.',
    },
    {
        number: '04',
        title: 'Struk thermal siap cetak',
        description:
            'Buka pratinjau struk berisi kode pesanan, waktu transaksi, rincian item, diskon kupon, pajak, dan kembalian untuk dicetak langsung dari browser.',
    },
    {
        number: '05',
        title: 'Pemesanan online dan QR meja',
        description:
            'Saat modul online aktif, pelanggan dapat melihat menu, memesan lewat tautan QR meja, menerapkan kupon yang berlaku, dan melacak status pesanan tanpa mengganggu kasir.',
    },
];

export default function Features({
    onlineOrderingEnabled,
}: {
    onlineOrderingEnabled: boolean;
}) {
    const ledgerItems = onlineOrderingEnabled
        ? operationalLedger
        : operationalLedger.slice(0, 2);

    return (
        <section
            id="kemampuan"
            className="scroll-mt-[72px] bg-[var(--sq-canvas)] py-12 sm:py-16 lg:py-20"
        >
            <div className="mx-auto max-w-[1200px] px-4 sm:px-6 lg:px-10">
                <div className="sq-card-feature p-6 sm:p-10 lg:p-16">
                    <div className="grid gap-6 lg:grid-cols-12 lg:items-end">
                        <div className="lg:col-span-7">
                            <p className="sq-eyebrow">Operasional Harian</p>
                            <h2 className="mt-4 font-editorial text-[clamp(2.25rem,3.8vw,3.25rem)] leading-[1.08] font-normal tracking-[-0.025em] text-balance text-[var(--sq-ink)]">
                                Dirancang mengikuti kerja nyata di toko.
                            </h2>
                        </div>
                        <p className="text-base leading-6 text-pretty text-[var(--sq-ink-muted)] lg:col-span-5">
                            Setiap bagian memakai data produk, stok, pajak, dan
                            transaksi yang sama. Tidak ada catatan terpisah
                            antara kasir, dapur, dan laporan.
                        </p>
                    </div>

                    <div className="mt-10 grid gap-5 md:grid-cols-2">
                        {featuredCapabilities.map((item) => (
                            <article
                                key={item.number}
                                className="flex flex-col justify-between gap-4 rounded-[24px] border border-[var(--sq-hairline-cool)] bg-[var(--sq-canvas)] p-6 sm:p-8 lg:rounded-[32px]"
                            >
                                <span className="font-public-mono text-xs font-medium text-[var(--sq-ink-eyebrow)] tabular-nums">
                                    {item.number}
                                </span>
                                <div>
                                    <h3 className="text-xl font-medium tracking-[-0.015em] text-[var(--sq-ink)] sm:text-2xl">
                                        {item.title}
                                    </h3>
                                    <p className="mt-3 text-base leading-6 text-[var(--sq-ink-muted)]">
                                        {item.description}
                                    </p>
                                </div>
                            </article>
                        ))}
                    </div>

                    <ol className="mt-8 divide-y divide-[var(--sq-hairline)] border-t border-[var(--sq-hairline)]">
                        {ledgerItems.map((item) => (
                            <li
                                key={item.number}
                                className="grid gap-3 py-6 sm:grid-cols-12 sm:items-baseline sm:gap-6"
                            >
                                <span className="font-public-mono text-xs font-medium text-[var(--sq-ink-eyebrow)] tabular-nums sm:col-span-1">
                                    {item.number}
                                </span>
                                <h3 className="text-lg font-medium tracking-[-0.01em] text-[var(--sq-ink)] sm:col-span-4">
                                    {item.title}
                                </h3>
                                <p className="text-base leading-6 text-[var(--sq-ink-muted)] sm:col-span-7">
                                    {item.description}
                                </p>
                            </li>
                        ))}
                    </ol>
                </div>
            </div>
        </section>
    );
}
