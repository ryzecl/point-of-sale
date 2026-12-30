import type { CheckoutFields } from '../use-checkout';

interface Props {
    data: CheckoutFields;
    setData: <K extends keyof CheckoutFields>(
        key: K,
        value: CheckoutFields[K],
    ) => void;
    tableNumber: number | null;
    requireStorePin: boolean;
}

export default function CustomerForm({
    data,
    setData,
    tableNumber,
    requireStorePin,
}: Props) {
    return (
        <section className="space-y-5 rounded-[24px] border border-[var(--sq-hairline)] bg-[var(--sq-canvas)] p-5 sm:p-6 lg:rounded-[32px]">
            <h2 className="text-lg font-medium tracking-[-0.01em] text-[var(--sq-ink)]">
                Detail pesanan
            </h2>
            {tableNumber !== null ? (
                <p className="rounded-[16px] bg-[var(--sq-cream)] px-4 py-3 text-sm font-medium text-[var(--sq-ink)]">
                    Makan di tempat, Meja {tableNumber}
                </p>
            ) : (
                <fieldset className="grid grid-cols-2 gap-3">
                    <legend className="mb-2 text-sm font-medium text-[var(--sq-ink)]">
                        Jenis pesanan
                    </legend>
                    {(['takeaway', 'dine_in'] as const).map((type) => (
                        <label
                            key={type}
                            className="flex min-h-12 cursor-pointer items-center gap-3 rounded-[16px] border border-[var(--sq-control-border)] bg-[var(--sq-canvas)] px-4 text-sm font-medium text-[var(--sq-ink)] transition-colors has-checked:border-[var(--sq-blue)] has-checked:bg-[var(--sq-cream)]"
                        >
                            <input
                                type="radio"
                                className="size-4 accent-[var(--sq-blue)]"
                                name="orderType"
                                checked={data.orderType === type}
                                onChange={() => setData('orderType', type)}
                            />
                            {type === 'takeaway'
                                ? 'Bawa pulang'
                                : 'Makan di tempat'}
                        </label>
                    ))}
                </fieldset>
            )}
            {tableNumber === null && data.orderType === 'dine_in' && (
                <div className="space-y-2">
                    <label
                        htmlFor="table"
                        className="block text-sm font-medium text-[var(--sq-ink)]"
                    >
                        Nomor meja
                        <span
                            className="ml-1 text-[var(--sq-critical)]"
                            aria-hidden="true"
                        >
                            *
                        </span>
                    </label>
                    <input
                        id="table"
                        required
                        type="number"
                        min={1}
                        max={999}
                        inputMode="numeric"
                        placeholder="Contoh: 4"
                        className="sq-input w-full font-public-mono tabular-nums"
                        value={data.tableNumber}
                        onChange={(e) => setData('tableNumber', e.target.value)}
                    />
                </div>
            )}
            <div className="space-y-2">
                <label
                    htmlFor="customer-name"
                    className="block text-sm font-medium text-[var(--sq-ink)]"
                >
                    Nama Anda
                    <span
                        className="ml-1 text-[var(--sq-critical)]"
                        aria-hidden="true"
                    >
                        *
                    </span>
                </label>
                <input
                    id="customer-name"
                    required
                    autoComplete="name"
                    maxLength={100}
                    placeholder="Nama pemesan"
                    className="sq-input w-full"
                    value={data.customerName}
                    onChange={(e) => setData('customerName', e.target.value)}
                />
            </div>
            <div className="space-y-2">
                <label
                    htmlFor="note"
                    className="block text-sm font-medium text-[var(--sq-ink)]"
                >
                    Catatan pesanan (opsional)
                </label>
                <textarea
                    id="note"
                    maxLength={255}
                    placeholder="Kurangi es, tanpa sambal…"
                    className="sq-input min-h-24 w-full py-3"
                    value={data.note}
                    onChange={(e) => setData('note', e.target.value)}
                />
            </div>
            {requireStorePin && (
                <div className="space-y-2">
                    <label
                        htmlFor="pin"
                        className="block text-sm font-medium text-[var(--sq-ink)]"
                    >
                        PIN toko hari ini
                        <span
                            className="ml-1 text-[var(--sq-critical)]"
                            aria-hidden="true"
                        >
                            *
                        </span>
                    </label>
                    <input
                        id="pin"
                        required
                        autoComplete="off"
                        inputMode="numeric"
                        pattern="[0-9]{4}"
                        maxLength={4}
                        aria-describedby="pin-help"
                        className="sq-input w-full font-public-mono tracking-widest tabular-nums"
                        value={data.storePin}
                        onChange={(e) =>
                            setData(
                                'storePin',
                                e.target.value.replace(/\D/g, ''),
                            )
                        }
                    />
                    <p
                        id="pin-help"
                        className="text-xs leading-5 text-[var(--sq-ink-muted)]"
                    >
                        Tanyakan empat digit PIN kepada staf atau lihat pada
                        papan di kasir.
                    </p>
                </div>
            )}
        </section>
    );
}
