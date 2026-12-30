const editorialModules = [
    {
        number: '01',
        title: 'Kasir & Integrasi Midtrans Snap',
        description:
            'Filter katalog aktif berdasarkan kategori, harga, atau ketersediaan. Pajak dihitung sesuai pengaturan toko, pembayaran tunai menampilkan kembalian langsung, dan transaksi non-tunai membuka sesi Midtrans Snap.',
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

export default function Features() {
    return (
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
                        Setiap bagian terhubung ke data produk, stok, dan
                        transaksi yang sama. Tidak ada modul hiasan yang
                        terpisah dari meja kasir.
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
    );
}
