# Architecture Guide — Full Modular Monolith

Dokumen ini menjelaskan struktur folder aktual dan aturan main arsitektur aplikasi **Point of Sale (POS)** ini (Laravel 13 + Inertia.js v3 + React 19 + Tailwind CSS v4 + Bun).

Untuk detail desain visual dan token UI, lihat [DESIGN.md](./DESIGN.md). Untuk panduan operasional agen AI & invariant bisnis harian, lihat [AGENTS.md](./AGENTS.md).

---

## 1. Gambaran Umum Arsitektur

Aplikasi menggunakan pola **Full Modular Monolith** dengan **Shared Kernel** (`app/`) dan **8 modul domain terisolasi** (`app/Modules/<Nama>/`).

Semua modul **hanya boleh bergantung satu arah ke Shared Kernel** (`app/Contracts/`, `app/DTOs/`, `app/Enums/`, `app/Events/`, `app/Support/Modules/`). Tidak ada modul yang boleh mengimpor modul lain secara langsung — sehingga bebas *circular dependency* (misal antara `Order` dan `Payment`).

```text
  ┌──────────────┐  ┌──────────────┐  ┌────────────────┐
  │   Catalog    │  │    Order     │  │    Payment     │
  └──────┬───────┘  └──────┬───────┘  └───────┬────────┘
         │                 │                  │
         ▼                 ▼                  ▼
  ┌────────────────────────────────────────────────────┐
  │              Shared Kernel (app/)                  │
  │  Contracts/ • DTOs/ • Enums/ • Events/ • Support/  │
  │  Models/{User,Role} • Auth/Fortify • Middleware/   │
  └──────▲─────────────────▲──────────────────▲────────┘
         │                 │                  │
  ┌──────┴───────┐  ┌──────┴───────┐  ┌───────┴────────┐
  │   Settings   │  │  Reporting   │  │ OnlineOrdering │
  └──────────────┘  └──────────────┘  └────────────────┘
                (+ AccessControl)
```

---

## 2. Struktur Folder Aktual

### 2.1. Shared Kernel (`app/`)

```text
app/
├── Actions/Fortify/             # Action auth Fortify (CreateNewUser, ResetUserPassword)
├── Concerns/                    # Trait validasi bersama (Password/ProfileValidationRules)
├── Console/Commands/
│   └── MakeModuleCommand.php    # Generator scaffold modul (php artisan make:module)
├── Contracts/                   # Interface lintas modul (Published Language)
│   ├── AppSettingsStore.php
│   ├── CatalogGateway.php
│   ├── DiscountGateway.php
│   ├── OrderingGateway.php
│   ├── PaymentGateway.php
│   └── TransactionalMailer.php
├── DTOs/                        # Readonly DTO lintas modul
│   ├── Catalog/
│   ├── Discount/
│   ├── Ordering/
│   └── Payment/
├── Enums/                       # Enum bersama (OrderStatus, PermissionName, PaymentFlow, NormalizedWebhookStatus)
├── Events/                      # Domain events (OrderPlaced, OrderPaid, OrderStatusChanged)
├── Http/
│   ├── Controllers/             # Controller core (HomeController, Controller, Settings/{Profile,Security})
│   ├── Middleware/              # HandleInertiaRequests, HandleAppearance, EnsureModuleEnabled
│   └── Requests/Settings/       # Request profil & keamanan akun Fortify
├── Models/
│   ├── Role.php                 # Model RBAC bersama (dipakai Gate/Spatie)
│   └── User.php                 # Model autentikasi bersama
├── Providers/
│   ├── AppServiceProvider.php
│   ├── FortifyServiceProvider.php
│   └── ModuleServiceProvider.php # Registrasi ModuleRegistry, MenuRegistry, Inertia namespace, & config/modules.php
├── Support/Modules/             # Engine modul (ModuleRegistry, MenuRegistry, Definition, HomePageHandler)
└── Modules/                     # Seluruh domain bisnis terisolasi di sini
```

### 2.2. Struktur Standar Modul (`app/Modules/<Nama>/`)

```text
app/Modules/<Nama>/
├── Contracts/                   # Interface INTERNAL modul (mis. PaymentGatewayContract untuk driver)
├── Database/
│   ├── Factories/
│   ├── Migrations/              # Dimuat otomatis via $this->loadMigrationsFrom(...)
│   └── Seeders/
├── Events/                      # (Opsional) Event internal modul
├── Listeners/                   # Listener untuk domain event Core (app/Events/*)
├── Http/
│   ├── Controllers/
│   ├── Requests/
│   └── Resources/
├── Models/                      # Internal modul (jangan di-import modul lain)
├── Services/                    # Logika bisnis & implementasi gateway kontrak Core
├── Resources/
│   ├── js/
│   │   ├── Pages/               # Inertia pages (dirender sebagai <Nama>::path/Page)
│   │   ├── Components/          # Komponen khusus modul (opsional)
│   │   ├── Hooks/               # Hook khusus modul (opsional)
│   │   └── Layouts/             # Layout khusus modul (opsional)
│   └── views/                   # Blade view modul (loadViewsFrom, mis. email/export)
├── Routes/
│   ├── web.php                  # Wajib bungkus middleware ['web', ...]
│   └── api.php                  # Wajib bungkus middleware 'api' + prefix('api')
├── Providers/
│   └── <Nama>ServiceProvider.php
└── Tests/                       # Test terisolasi modul (testsuite "Modules" di phpunit.xml)
```

### 2.3. Frontend Shared Shell (`resources/js/`)

- `resources/js/app.tsx` — bootstrap Inertia v3 dengan resolver `import.meta.glob` untuk:
  - `./pages/**/*.tsx` (halaman shared kernel: `auth/`, `landing/`, `settings/`)
  - `../../app/Modules/*/Resources/js/Pages/**/*.tsx` (halaman modul: `<Nama>::<Page>`)
- `resources/css/app.css` — entry Tailwind CSS v4 dengan direktif `@source` memindai `app/Modules/*/Resources/`.
- `resources/js/components/`, `hooks/`, `layouts/`, `lib/`, `types/` — komponen UI bersama (`shadcn/ui`), layout aplikasi, helper, dan tipe TypeScript bersama.
- Halaman bisnis **tidak lagi** ditaruh di `resources/js/pages/`.

### 2.4. Root `database/`, `routes/`, dan `tests/`

- `database/migrations/` — hanya migrasi Shared Kernel (`users`, `cache`, `jobs`, `two_factor`, `personal_access_tokens`, `permission_tables`). Migrasi domain berada di `app/Modules/<Nama>/Database/Migrations/`.
- `database/seeders/` — `DatabaseSeeder.php` (orkestrator), `UserSeeder.php`, `RolePermissionSeeder.php`. Seeder domain berada di `app/Modules/<Nama>/Database/Seeders/`.
- `routes/web.php` — hanya `GET /` (`HomeController`) dan `require settings.php` (profil/keamanan akun).
- `routes/api.php` — hanya `GET /api/user` (`auth:sanctum`).
- `tests/Feature/` — test lintas sistem (`ModuleSystemTest`, `Auth/*`, `Settings/*`, `ExampleTest`). Test per domain berada di `app/Modules/<Nama>/Tests/`.

---

## 3. Peta 9 Modul Aktif (`config/modules.php`)

| Modul | Tanggung Jawab | Kontrak yang Diimplementasi | Inertia Namespace | View Namespace | Feature Toggle |
|---|---|---|---|---|---|
| `Settings` | Pengaturan toko, pajak, gateway pembayaran terenkripsi, SMTP email, toggle modul | `AppSettingsStore`, `TransactionalMailer` | `Settings::Index` | — | — (Core) |
| `AccessControl` | Manajemen user dan role/permission RBAC (di atas `App\Models\{User,Role}`) | — | `AccessControl::users/*`, `AccessControl::roles/*` | — | — (Core) |
| `Catalog` | Kategori, item menu, diskon, manajemen stok atomik | `CatalogGateway` | `Catalog::items/*`, `Catalog::categories/*` | — | — (Core) |
| `CashManagement` | Satu register utama, shift kas, ledger penjualan tunai/pergerakan kas, rekonsiliasi saldo fisik dan ringkasan closing harian | `CashDrawerGateway` | `CashManagement::Index` | — | `cash_management` (locked ON) |
| `Discounts` | Kupon & voucher diskon (fixed/persen, max diskon, rentang waktu, kuota usage, minimal pembelian, scope channel) | `DiscountGateway` | `Discounts::admin/Index` | — | `discounts` (default ON) |
| `Payment` | Driver pembayaran (`MidtransGateway`, `ManualQrisGateway`), webhook receiver (`POST /api/webhooks/payment/{provider}` & legacy `/api/webhook/midtrans`) | `PaymentGateway` | — | — | — (Core) |
| `Order` | Kasir offline, daftar/detail order, transisi status, cancel/expire otomatis (`orders:expire-pending`) | `OrderingGateway` | `Order::cashier/Index`, `Order::orders/*` | — | `kitchen_workflow` (default ON) |
| `Reporting` | Read-model analitik dashboard & laporan penjualan + export Excel (`.xlsx`) | — | `Reporting::dashboard/Index`, `Reporting::sales/Index` | `reporting::exports.sales` | `sales_reports` (default ON) |
| `OnlineOrdering` | Storefront publik (`/`, `/menu`), QR meja (`/order/{token}`), checkout, riwayat sesi/email terverifikasi, notifikasi email | — (`HomePageHandler`) | `OnlineOrdering::admin/tables/Index`, `OnlineOrdering::public/*` | `online-ordering::mail.*` | `online_ordering` (default OFF) |

### 3.1. Invariant Cash Closing

- Hanya ada satu shift terbuka untuk `Register Utama`; transaksi tunai POS ditolak jika belum ada shift terbuka.
- Penjualan tunai dicatat satu kali saat order pertama kali berstatus lunas. Transfer dan QRIS tidak menambah saldo laci.
- Saldo harapan = saldo awal + penjualan tunai + uang masuk - uang keluar - refund tunai.
- Menutup shift menyimpan snapshot kas harapan, kas fisik, dan selisih. Selisih wajib memiliki catatan; histori shift tidak diedit untuk menghilangkan selisih.
- Laporan penjualan memakai `paid_at` (fallback ke `created_at` untuk order lama), sedangkan closing memakai pergerakan kas pada shift.

---

## 4. Aturan Main (Golden Rules)

### 4.1. Larangan Mutlak Import Lintas Modul
- **Dilarang** mengimpor class `App\Modules\<Lain>\*` dari modul mana pun (kecuali di dalam folder `Tests/` untuk setup data pengujian).
- Aturan ini **ditegakkan otomatis** oleh `tests/Feature/ModuleSystemTest.php::test_all_modules_respect_strict_boundaries_and_resolve_assets()`.
- Modul `OnlineOrdering` juga memiliki guardrail tambahan di `app/Modules/OnlineOrdering/Tests/ModuleBoundaryTest.php` yang melarang import `App\Models\*`, `App\Services\*`, dan `App\Http\Resources\*`.

### 4.2. Jalur Komunikasi Resmi Antar-Modul
- **Synchronous (butuh balasan langsung):** panggil interface di `app/Contracts/*` dengan parameter/return berupa primitif atau DTO readonly di `app/DTOs/*`.
- **Asynchronous / side effect:** dispatch domain event di `app/Events/*` (`OrderPlaced`, `OrderPaid`, `OrderStatusChanged`) di dalam `DB::afterCommit(...)`. Jangan gunakan Eloquent observer lintas modul.

### 4.3. Kenapa `Contracts/`, `DTOs/`, `Events/`, dan `Enums/` di `app/`?
- **Mencegah circular dependency:** `Order` memanggil `PaymentGateway` saat membuat pembayaran, sedangkan `Payment` memanggil `OrderingGateway` saat memproses webhook. Karena keduanya hanya mengimpor `app/Contracts/*`, arah dependensi selalu satu arah ke tengah (`Order -> app/Contracts <- Payment`).
- **Menjaga Shared Kernel tetap bersih:** `ModuleRegistry` dan `HandleInertiaRequests` hanya bergantung ke `App\Contracts\AppSettingsStore` tanpa pernah mengetahui keberadaan `app/Modules/Settings/`.
- **Kontrak internal tetap di dalam modul:** interface yang hanya dipakai di dalam satu modul (contoh: `app/Modules/Payment/Contracts/PaymentGatewayContract.php` untuk driver pembayaran) tetap tinggal di dalam modulnya.

### 4.4. Disiplin Read-Model (`Reporting`)
- Modul `Reporting` tidak mengimpor Model dari `Order` atau `Catalog`.
- Query analitik menggunakan `DB::table(...)` secara langsung dan **wajib** menyertakan `->whereNull('deleted_at')` pada setiap tabel yang memakai `SoftDeletes` (`orders`, `order_items`, `items`).
- Semua query agregasi harus tetap kompatibel dengan MySQL (produksi/Laragon) dan SQLite (test).

### 4.5. Migrasi, Transaksi & Concurrency
- Setiap modul memuat migrasinya sendiri melalui `$this->loadMigrationsFrom(__DIR__.'/../Database/Migrations')`.
- Untuk tabel baru lintas modul (contoh: `guest_purchases.order_id`), gunakan `unsignedBigInteger('order_id')` + index tanpa foreign key ketat lintas modul agar batas domain tetap longgar.
- Pengurangan/pengembalian stok (`CatalogGateway::reserveAndDeductStock` / `restoreStock`) dan pemrosesan webhook pembayaran wajib berada dalam `DB::transaction()` + `lockForUpdate()`, serta bersifat *idempotent* untuk status yang sudah `paid` atau `cancelled`.

### 4.6. Route & Urutan Boot ServiceProvider
- `ModuleServiceProvider::register()` mendaftarkan semua provider dari `config/modules.php` pada fase **`register()`** (bukan `boot()`) agar binding kontrak seperti `AppSettingsStore` sudah tersedia sebelum `boot()` mana pun berjalan.
- `loadRoutesFrom()` tidak otomatis menambahkan middleware/prefix:
  - `Routes/web.php` wajib membungkus route dengan `Route::middleware(['web', ...])`.
  - `Routes/api.php` wajib membungkus route dengan `Route::middleware('api')->prefix('api')`.
- Modul yang bisa di-toggle wajib membungkus route-nya dengan middleware `module:<key>` (return `404` saat OFF).

### 4.7. Frontend, Inertia & Tailwind v4
- Render halaman modul memakai format `Inertia::render('<NamaModul>::<path/Halaman>', $props)`.
- Setiap modul yang punya halaman React wajib mendaftarkan namespace-nya di `ServiceProvider::boot()`:
  ```php
  $modules->registerInertiaNamespace('NamaModul', __DIR__.'/../Resources/js/Pages');
  ```
- `resources/views/app.blade.php` memakai `ModuleRegistry::resolveVitePageEntry()` agar entry Vite untuk halaman modul ter-resolve dengan benar (termasuk normalisasi path Windows).
- Jangan memodifikasi primitive `resources/js/components/ui/*` hanya untuk mengubah tampilan satu halaman.
- Selalu gunakan **Bun** (`bun`, `bun run`, `bun x`), **bukan** `npm`, `npx`, `yarn`, atau `pnpm`.

---

## 5. Menambah Modul Baru & Checklist Verifikasi

### 5.1. Scaffold Modul Baru

```bash
php artisan make:module Discounts --key=discounts --description="Promo and voucher rules"
```

Setelah di-generate:
1. Daftarkan `App\Modules\Discounts\Providers\DiscountsServiceProvider::class` di `config/modules.php`.
2. Tambahkan halaman React di `app/Modules/Discounts/Resources/js/Pages/` dan render dengan `Discounts::...`.
3. Jika perlu komunikasi lintas modul, tambahkan kontrak/DTO di `app/Contracts/` & `app/DTOs/` atau dengarkan event di `app/Events/`.

### 5.2. Checklist Verifikasi Wajib Setelah Perubahan

```bash
composer dump-autoload
php artisan optimize:clear
bun run build
bun run types:check
bun run lint:check
php artisan test
php artisan test app/Modules/<NamaModul>/Tests
vendor/bin/pint --test
```

> Catatan: jalankan `bun run build` **sebelum** `php artisan test` bila menambah atau memindahkan halaman Inertia agar `public/build/manifest.json` selalu sinkron.
