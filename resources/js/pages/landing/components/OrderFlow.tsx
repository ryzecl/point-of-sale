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

export default function OrderFlow() {
    return (
        <section
            id="alur"
            className="scroll-mt-16 bg-zinc-950 py-14 text-zinc-50 md:py-24 dark:border-y dark:border-zinc-800 dark:bg-zinc-900"
        >
            <div className="mx-auto max-w-6xl px-4 sm:px-6">
                <div className="grid gap-6 lg:grid-cols-12 lg:items-end">
                    <div className="lg:col-span-7">
                        <h2 className="font-heading text-2xl font-bold tracking-tight text-balance text-zinc-50 sm:text-4xl">
                            Alur pesanan terkunci dari pembayaran sampai diantar
                            ke meja
                        </h2>
                    </div>
                    <div className="lg:col-span-5">
                        <p className="text-sm leading-6 text-zinc-300 sm:text-base">
                            Saat pesanan dibuat, baris produk dikunci secara
                            atomik supaya dua kasir tidak menjual stok terakhir
                            bersamaan.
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
    );
}
