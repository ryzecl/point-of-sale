import type { KeyboardEvent } from 'react';
import { useState } from 'react';

type RoleId = 'super_admin' | 'admin' | 'cashier' | 'chef';

type AccessLevel = 'full' | 'manage' | 'limited' | 'none';

interface ModuleAccessRow {
    module: string;
    accessLabel: string;
    level: AccessLevel;
    detail: string;
}

interface RoleSpec {
    id: RoleId;
    name: string;
    summary: string;
    transitions: string[];
    modules: ModuleAccessRow[];
}

const ROLE_SPECS: RoleSpec[] = [
    {
        id: 'super_admin',
        name: 'Super Admin',
        summary:
            'Memegang kendali penuh atas seluruh modul toko, metode pembayaran, pengaturan modul, akun pengguna, dan peran termasuk pengecualian akses per staf.',
        transitions: [
            'Pending ke Settlement',
            'Settlement ke Cooked',
            'Cooked ke Served',
        ],
        modules: [
            {
                module: 'Dashboard & Laporan',
                accessLabel: 'Akses penuh',
                level: 'full',
                detail: 'Pantau omzet, metode bayar, produk terlaris, dan ekspor Excel.',
            },
            {
                module: 'Kasir POS & Laci Kas',
                accessLabel: 'Akses penuh',
                level: 'full',
                detail: 'Layani transaksi tunai/non-tunai serta buka dan tutup shift kas.',
            },
            {
                module: 'Antrean Pesanan',
                accessLabel: 'Akses penuh',
                level: 'full',
                detail: 'Kelola seluruh tahap status dan batalkan pesanan pending.',
            },
            {
                module: 'Menu, Kategori & Kupon',
                accessLabel: 'Akses penuh',
                level: 'full',
                detail: 'Atur katalog, batas stok minimum, dan aturan kupon diskon.',
            },
            {
                module: 'Pengguna & Peran',
                accessLabel: 'Akses penuh',
                level: 'full',
                detail: 'Atur peran bawaan serta izin tambahan atau pencabutan per akun.',
            },
        ],
    },
    {
        id: 'admin',
        name: 'Admin',
        summary:
            'Mengelola operasional toko harian, katalog menu, akun staf, dan peran non-Super Admin tanpa akses ke pengaturan pembayaran sensitif atau pengaktifan modul.',
        transitions: [
            'Pending ke Settlement',
            'Settlement ke Cooked',
            'Cooked ke Served',
        ],
        modules: [
            {
                module: 'Dashboard & Laporan',
                accessLabel: 'Akses laporan',
                level: 'limited',
                detail: 'Pantau performa periode dan unduh laporan Excel terfilter.',
            },
            {
                module: 'Kasir POS & Laci Kas',
                accessLabel: 'Operasional',
                level: 'manage',
                detail: 'Layani transaksi langsung, cetak struk, dan kelola shift kas.',
            },
            {
                module: 'Antrean Pesanan',
                accessLabel: 'Akses penuh',
                level: 'full',
                detail: 'Konfirmasi pembayaran, dapur, hingga pengantaran ke meja.',
            },
            {
                module: 'Menu, Kategori & Kupon',
                accessLabel: 'Lihat, tambah, ubah',
                level: 'manage',
                detail: 'Perbarui harga, foto, status aktif, stok, dan promo toko.',
            },
            {
                module: 'Pengguna & Peran',
                accessLabel: 'Non-Super Admin',
                level: 'manage',
                detail: 'Kelola akun operasional di luar peran Super Admin.',
            },
        ],
    },
    {
        id: 'cashier',
        name: 'Kasir',
        summary:
            'Berfokus pada meja kasir, penerimaan pembayaran tunai atau non-tunai, cetak struk thermal, serta pengantaran pesanan yang selesai disiapkan.',
        transitions: ['Pending ke Settlement', 'Cooked ke Served'],
        modules: [
            {
                module: 'Dashboard & Laporan',
                accessLabel: 'Lihat ringkasan',
                level: 'limited',
                detail: 'Tinjau rekap penjualan harian saat shift berjalan.',
            },
            {
                module: 'Kasir POS & Laci Kas',
                accessLabel: 'Akses penuh',
                level: 'full',
                detail: 'Catat transaksi, hitung kembalian, dan catat uang masuk/keluar.',
            },
            {
                module: 'Antrean Pesanan',
                accessLabel: 'Bayar dan antar',
                level: 'manage',
                detail: 'Konfirmasi pembayaran pending dan tandai pesanan diantar.',
            },
            {
                module: 'Menu, Kategori & Kupon',
                accessLabel: 'Tidak diakses',
                level: 'none',
                detail: 'Perubahan katalog dan kupon diatur oleh Admin.',
            },
            {
                module: 'Pengguna & Peran',
                accessLabel: 'Tidak diakses',
                level: 'none',
                detail: 'Terbatas untuk Admin dan Super Admin.',
            },
        ],
    },
    {
        id: 'chef',
        name: 'Koki',
        summary:
            'Membaca antrean pesanan yang sudah lunas dan menandai pesanan selesai dimasak supaya kasir segera mengantar ke meja pelanggan.',
        transitions: ['Settlement ke Cooked'],
        modules: [
            {
                module: 'Dashboard & Laporan',
                accessLabel: 'Lihat ringkasan',
                level: 'limited',
                detail: 'Melihat gambaran singkat aktivitas pesanan hari ini.',
            },
            {
                module: 'Kasir POS & Laci Kas',
                accessLabel: 'Tidak diakses',
                level: 'none',
                detail: 'Transaksi dan uang laci dikelola oleh kasir.',
            },
            {
                module: 'Antrean Pesanan',
                accessLabel: 'Antrean dapur',
                level: 'manage',
                detail: 'Ubah status pesanan dari Settlement menjadi Cooked.',
            },
            {
                module: 'Menu, Kategori & Kupon',
                accessLabel: 'Tidak diakses',
                level: 'none',
                detail: 'Perubahan katalog diatur oleh pengelola toko.',
            },
            {
                module: 'Pengguna & Peran',
                accessLabel: 'Tidak diakses',
                level: 'none',
                detail: 'Terbatas untuk Admin dan Super Admin.',
            },
        ],
    },
];

function getAccessBadgeClass(level: AccessLevel): string {
    switch (level) {
        case 'full':
            return 'border border-[var(--sq-green)] bg-[var(--sq-canvas)] text-[var(--sq-green)]';
        case 'manage':
            return 'border border-[var(--sq-blue)] bg-[var(--sq-canvas)] text-[var(--sq-blue)]';
        case 'limited':
            return 'border border-[var(--sq-control-border)] bg-[var(--sq-cream)] text-[var(--sq-ink)]';
        case 'none':
            return 'border border-[var(--sq-hairline)] bg-[var(--sq-canvas)] text-[var(--sq-ink-muted)]';
    }
}

export default function RoleAccessMatrix() {
    const [activeRoleId, setActiveRoleId] = useState<RoleId>('super_admin');

    const activeRole =
        ROLE_SPECS.find((role) => role.id === activeRoleId) ?? ROLE_SPECS[0];

    const handleTabKeyDown = (
        event: KeyboardEvent<HTMLButtonElement>,
        currentIndex: number,
    ) => {
        if (event.key === 'ArrowRight') {
            event.preventDefault();
            const nextIndex = (currentIndex + 1) % ROLE_SPECS.length;
            setActiveRoleId(ROLE_SPECS[nextIndex].id);
        } else if (event.key === 'ArrowLeft') {
            event.preventDefault();
            const prevIndex =
                (currentIndex - 1 + ROLE_SPECS.length) % ROLE_SPECS.length;
            setActiveRoleId(ROLE_SPECS[prevIndex].id);
        }
    };

    return (
        <div className="space-y-5">
            <div
                role="tablist"
                aria-label="Pilih peran operasional"
                className="flex flex-wrap gap-2"
            >
                {ROLE_SPECS.map((role, index) => {
                    const isSelected = role.id === activeRole.id;

                    return (
                        <button
                            key={role.id}
                            id={`role-tab-${role.id}`}
                            type="button"
                            role="tab"
                            aria-selected={isSelected}
                            aria-controls={`role-panel-${role.id}`}
                            onClick={() => setActiveRoleId(role.id)}
                            onKeyDown={(event) =>
                                handleTabKeyDown(event, index)
                            }
                            className={`inline-flex min-h-11 items-center justify-center rounded-full px-5 text-sm font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--sq-blue)] motion-reduce:transition-none ${
                                isSelected
                                    ? 'bg-[var(--sq-ink)] text-[var(--sq-canvas)]'
                                    : 'border border-[var(--sq-control-border)] bg-[var(--sq-canvas)] text-[var(--sq-ink)] hover:border-[var(--sq-ink)]'
                            }`}
                        >
                            {role.name}
                        </button>
                    );
                })}
            </div>

            <div
                id={`role-panel-${activeRole.id}`}
                role="tabpanel"
                aria-labelledby={`role-tab-${activeRole.id}`}
                className="sq-card-composite grid gap-8 p-6 sm:p-10 lg:grid-cols-12"
            >
                <div className="flex flex-col justify-between gap-6 lg:col-span-4">
                    <div>
                        <p className="sq-eyebrow">Peran Aktif</p>
                        <h3 className="mt-2 text-2xl font-medium tracking-[-0.02em] text-[var(--sq-ink)]">
                            {activeRole.name}
                        </h3>
                        <p className="mt-3 text-sm leading-6 text-[var(--sq-ink-muted)] sm:text-[15px]">
                            {activeRole.summary}
                        </p>
                    </div>

                    <div className="rounded-[20px] bg-[var(--sq-cream)] p-5">
                        <p className="text-xs font-medium text-[var(--sq-ink)]">
                            Transisi Status yang Diizinkan
                        </p>
                        <ul className="mt-3 space-y-1.5 font-public-mono text-xs text-[var(--sq-ink-medium)]">
                            {activeRole.transitions.map((transition) => (
                                <li key={transition}>{transition}</li>
                            ))}
                        </ul>
                    </div>
                </div>

                <div className="lg:col-span-8">
                    <ul className="divide-y divide-[var(--sq-hairline)] border-y border-[var(--sq-hairline)]">
                        {activeRole.modules.map((row) => (
                            <li
                                key={row.module}
                                className="flex flex-col gap-3 py-4 sm:flex-row sm:items-center sm:justify-between sm:gap-4"
                            >
                                <div className="min-w-0">
                                    <p className="text-sm font-medium text-[var(--sq-ink)] sm:text-[15px]">
                                        {row.module}
                                    </p>
                                    <p className="mt-0.5 text-sm text-[var(--sq-ink-muted)]">
                                        {row.detail}
                                    </p>
                                </div>
                                <span
                                    className={`inline-flex w-fit shrink-0 items-center rounded-full px-3 py-1 font-public-mono text-xs font-medium ${getAccessBadgeClass(row.level)}`}
                                >
                                    {row.accessLabel}
                                </span>
                            </li>
                        ))}
                    </ul>
                </div>
            </div>
        </div>
    );
}
