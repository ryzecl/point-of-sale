import type { KeyboardEvent } from 'react';
import { useState } from 'react';
import { Badge } from '@/components/ui/badge';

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
            'Memegang kendali penuh atas seluruh modul operasional, laporan, pengaturan pengguna, dan peran termasuk akun Super Admin lainnya.',
        transitions: [
            'Pending ke Settlement',
            'Settlement ke Cooked',
            'Cooked ke Served',
        ],
        modules: [
            {
                module: 'Dashboard',
                accessLabel: 'Akses penuh',
                level: 'full',
                detail: 'Ringkasan omzet, tren pembayaran, dan menu terlaris.',
            },
            {
                module: 'Kasir POS',
                accessLabel: 'Akses penuh',
                level: 'full',
                detail: 'Buat pesanan tunai atau QRIS/Transfer Midtrans.',
            },
            {
                module: 'Antrean Pesanan',
                accessLabel: 'Akses penuh',
                level: 'full',
                detail: 'Jalankan seluruh tahap status dan batalkan pending.',
            },
            {
                module: 'Menu & Kategori',
                accessLabel: 'Akses penuh',
                level: 'full',
                detail: 'Lihat, tambah, ubah, dan hapus data menu/kategori.',
            },
            {
                module: 'Laporan & Export Excel',
                accessLabel: 'Akses penuh',
                level: 'full',
                detail: 'Filter periode laporan dan unduh file .xlsx.',
            },
            {
                module: 'Pengguna & Peran',
                accessLabel: 'Akses penuh',
                level: 'full',
                detail: 'Kelola seluruh akun dan izin peran sistem.',
            },
        ],
    },
    {
        id: 'admin',
        name: 'Admin',
        summary:
            'Mengelola jalannya toko harian, katalog menu, akun staf, dan peran non-Super Admin tanpa izin hapus permanen pada data inti.',
        transitions: [
            'Pending ke Settlement',
            'Settlement ke Cooked',
            'Cooked ke Served',
        ],
        modules: [
            {
                module: 'Dashboard',
                accessLabel: 'Akses penuh',
                level: 'full',
                detail: 'Pantau pendapatan dan performa produk per periode.',
            },
            {
                module: 'Kasir POS',
                accessLabel: 'Akses kasir',
                level: 'manage',
                detail: 'Layani transaksi langsung dan cetak struk thermal.',
            },
            {
                module: 'Antrean Pesanan',
                accessLabel: 'Akses penuh',
                level: 'full',
                detail: 'Proses konfirmasi bayar, dapur, hingga pengantaran.',
            },
            {
                module: 'Menu & Kategori',
                accessLabel: 'Lihat, tambah, ubah',
                level: 'manage',
                detail: 'Perbarui harga, foto, status aktif, dan stok.',
            },
            {
                module: 'Laporan & Export Excel',
                accessLabel: 'Lihat laporan',
                level: 'limited',
                detail: 'Tinjau penjualan dan unduh laporan Excel terfilter.',
            },
            {
                module: 'Pengguna & Peran',
                accessLabel: 'Lihat, tambah, ubah',
                level: 'manage',
                detail: 'Atur akun operasional di luar peran Super Admin.',
            },
        ],
    },
    {
        id: 'cashier',
        name: 'Kasir',
        summary:
            'Berfokus pada pelayanan meja kasir, penerimaan pembayaran tunai atau Midtrans Snap, serta pengantaran pesanan yang selesai dimasak.',
        transitions: ['Pending ke Settlement', 'Cooked ke Served'],
        modules: [
            {
                module: 'Dashboard',
                accessLabel: 'Lihat ringkasan',
                level: 'limited',
                detail: 'Pantau ringkasan harian saat shift berlangsung.',
            },
            {
                module: 'Kasir POS',
                accessLabel: 'Akses kasir',
                level: 'full',
                detail: 'Kelola keranjang, hitung kembalian, dan cetak struk.',
            },
            {
                module: 'Antrean Pesanan',
                accessLabel: 'Tahap bayar & antar',
                level: 'manage',
                detail: 'Konfirmasi bayar pending dan tandai sudah diantar.',
            },
            {
                module: 'Menu & Kategori',
                accessLabel: 'Tidak diakses',
                level: 'none',
                detail: 'Katalog diubah oleh Admin atau Super Admin.',
            },
            {
                module: 'Laporan & Export Excel',
                accessLabel: 'Lihat laporan',
                level: 'limited',
                detail: 'Cek rekap transaksi dan export Excel bila perlu.',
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
            'Melihat layar antrean dapur yang sudah lunas dan menandai pesanan selesai dimasak agar kasir segera mengantar ke meja.',
        transitions: ['Settlement ke Cooked'],
        modules: [
            {
                module: 'Dashboard',
                accessLabel: 'Lihat ringkasan',
                level: 'limited',
                detail: 'Melihat gambaran singkat aktivitas pesanan.',
            },
            {
                module: 'Kasir POS',
                accessLabel: 'Tidak diakses',
                level: 'none',
                detail: 'Pembuatan transaksi ditangani oleh kasir.',
            },
            {
                module: 'Antrean Pesanan',
                accessLabel: 'Antrean dapur',
                level: 'manage',
                detail: 'Tandai pesanan Settlement menjadi Cooked.',
            },
            {
                module: 'Menu & Kategori',
                accessLabel: 'Tidak diakses',
                level: 'none',
                detail: 'Perubahan katalog diatur oleh pengelola.',
            },
            {
                module: 'Laporan & Export Excel',
                accessLabel: 'Tidak diakses',
                level: 'none',
                detail: 'Data keuangan hanya untuk peran terkait.',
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
            return 'border border-emerald-200 bg-emerald-100 text-emerald-800 dark:border-emerald-800/60 dark:bg-emerald-950/60 dark:text-emerald-300';
        case 'manage':
            return 'border border-blue-200 bg-blue-100 text-blue-800 dark:border-blue-800/60 dark:bg-blue-950/60 dark:text-blue-300';
        case 'limited':
            return 'border border-amber-200 bg-amber-100 text-amber-900 dark:border-amber-800/60 dark:bg-amber-950/60 dark:text-amber-300';
        case 'none':
            return 'border border-border bg-zinc-100 text-zinc-700 dark:bg-zinc-800 dark:text-zinc-300';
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
        <div className="overflow-hidden rounded-xl border border-border bg-card surface-ring">
            <div
                role="tablist"
                aria-label="Pilih peran operasional"
                className="grid grid-cols-2 border-b border-border bg-background sm:grid-cols-4"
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
                            className={`flex min-h-11 items-center justify-center border-b-2 px-4 py-3.5 text-sm font-semibold transition-colors focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none motion-reduce:transition-none ${
                                isSelected
                                    ? 'border-foreground bg-card text-foreground'
                                    : 'border-transparent bg-muted/50 text-zinc-600 hover:bg-muted hover:text-foreground dark:text-zinc-300'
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
                className="grid gap-8 p-5 sm:p-8 lg:grid-cols-12"
            >
                <div className="flex flex-col justify-between gap-6 lg:col-span-4">
                    <div>
                        <p className="font-mono text-xs text-muted-foreground">
                            Peran aktif
                        </p>
                        <h3 className="mt-1.5 font-heading text-2xl font-bold tracking-tight text-foreground">
                            {activeRole.name}
                        </h3>
                        <p className="mt-3 text-sm leading-6 text-muted-foreground">
                            {activeRole.summary}
                        </p>
                    </div>

                    <div className="rounded-lg border border-border bg-muted/50 p-4">
                        <p className="text-xs font-semibold text-foreground">
                            Transisi Status Pesanan
                        </p>
                        <ul className="mt-2.5 space-y-1.5 font-mono text-xs text-zinc-700 dark:text-zinc-200">
                            {activeRole.transitions.map((transition) => (
                                <li key={transition}>{transition}</li>
                            ))}
                        </ul>
                    </div>
                </div>

                <div className="lg:col-span-8">
                    <ul className="divide-y divide-border border-y border-border">
                        {activeRole.modules.map((row) => (
                            <li
                                key={row.module}
                                className="flex flex-col gap-2 py-4 sm:flex-row sm:items-center sm:justify-between sm:gap-4"
                            >
                                <div className="min-w-0">
                                    <p className="font-heading text-sm font-semibold text-foreground">
                                        {row.module}
                                    </p>
                                    <p className="mt-0.5 text-sm text-muted-foreground">
                                        {row.detail}
                                    </p>
                                </div>
                                <Badge
                                    className={`w-fit shrink-0 font-mono text-xs font-medium ${getAccessBadgeClass(row.level)}`}
                                >
                                    {row.accessLabel}
                                </Badge>
                            </li>
                        ))}
                    </ul>
                </div>
            </div>
        </div>
    );
}
