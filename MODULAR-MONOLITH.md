# Modular Monolith Blueprint — Laravel + Inertia.js + Tailwind CSS v4

> **Tujuan Dokumen Ini:** Menjadi *context & architecture guide* bagi AI Agent (dan tim developer) untuk merancang dan membangun aplikasi **Modular Monolith** modern berbasis **Laravel 11/12 + Inertia.js (React/Vue) + Tailwind CSS v4** yang siap dikerjakan paralel oleh beberapa developer (contoh: proyek **E-Commerce**).

---

## 1. Instruksi untuk AI Agent (Cara Menggunakan Dokumen Ini)

Sebelum mulai menulis kode atau men-scaffold proyek baru, AI Agent **WAJIB** melakukan sesi *discovery* singkat dengan menanyakan kebutuhan spesifik proyek kepada user menggunakan daftar pertanyaan berikut:

### Daftar Pertanyaan Discovery (Tanyakan ke User di Awal)
1. **Frontend Stack Inertia:** Mau pakai **React (TypeScript)** atau **Vue 3 (TypeScript)**? Apakah perlu UI kit seperti *shadcn/ui*, *PrimeVue*, atau *Tailwind murni*?
2. **Pendekatan Modularitas:**
   - **Opsi A — `internachi/modular`** *(Direkomendasikan untuk tim multi-dev)*: tiap modul di `app-modules/<ModuleName>/` sebagai Composer local package lengkap dengan `ServiceProvider`, `routes`, `migrations`, `tests`, dan generator `php artisan make:module`.
   - **Opsi B — Custom Ringan (`app/Modules/` + `config/modules.php`)** *(Terinspirasi pola `app/Features/`)*: zero third-party dependency, auto-load route/migration/view lewat `AppServiceProvider`, plus custom Artisan command `php artisan make:module`.
3. **Database & Skala:** Pakai **PostgreSQL**, **MySQL/MariaDB**, atau **Oracle**? Apakah 1 database bersama dengan prefix tabel per modul (misal `cat_products`, `ord_orders`, `inv_stocks`), atau schema terpisah?
4. **Domain Modul Utama (MVP):** Modul apa saja yang dibangun di fase 1? *(Contoh E-Commerce: `Auth/User`, `Catalog`, `Cart`, `Checkout`, `Order`, `Payment`, `Inventory`, `Promotion`, `Notification`, `Admin/Backoffice`).*
5. **Jumlah Developer & Pembagian Kepemilikan Modul:** Berapa developer di tim dan siapa memegang modul apa?
6. **Integrasi Eksternal:** Payment gateway apa (Midtrans / Xendit / Stripe), ekspedisi (RajaOngkir / Biteship), dan channel notifikasi (Email / WhatsApp / Queue Redis)?
7. **Auth & RBAC:** Apakah butuh multi-role (Customer, Seller/Tenant, Admin, Finance) dan sidebar dinamis berbasis permission?

---

## 2. Konsep Inti Modular Monolith

Modular Monolith menggabungkan **kemudahan deploy 1 aplikasi (monolith)** dengan **kebersihan batas domain ala microservices**:
* Setiap fitur/domain bisnis berdiri dalam **1 folder modul terisolasi** (backend + frontend + routes + migrations + tests).
* **1 developer = 1 atau beberapa modul** → meminimalkan *merge conflict* saat kerja paralel.
* Jika suatu saat 1 modul butuh scaling terpisah (misal `Payment` atau `Inventory`), modul tersebut mudah diekstrak menjadi microservice karena batas kontraknya sudah jelas sejak awal.

---

## 3. Struktur Folder yang Direkomendasikan

Contoh struktur menggunakan `app-modules/` (atau `app/Modules/` jika memilih Opsi B):

```text
project-root/
├── app/                          # Shared Kernel (Base classes, shared Auth, global Middleware)
├── app-modules/                  # Seluruh modul bisnis terisolasi di sini
│   ├── Catalog/
│   │   ├── Contracts/            # Interface & DTO publik yang boleh diakses modul lain
│   │   ├── Database/
│   │   │   ├── Migrations/
│   │   │   └── Seeders/
│   │   ├── Events/               # Domain events (misal: ProductPriceChanged)
│   │   ├── Http/
│   │   │   ├── Controllers/
│   │   │   └── Requests/
│   │   ├── Models/               # Internal modul (JANGAN di-import langsung modul lain)
│   │   ├── Services/
│   │   ├── Resources/
│   │   │   └── js/
│   │   │       ├── Pages/        # Inertia Pages (ProductIndex.tsx, ProductDetail.tsx)
│   │   │       └── Components/   # Komponen UI khusus modul Catalog
│   │   ├── Routes/
│   │   │   ├── web.php
│   │   │   └── api.php
│   │   ├── Providers/
│   │   │   └── CatalogServiceProvider.php
│   │   └── Tests/
│   ├── Cart/
│   ├── Checkout/
│   ├── Order/
│   ├── Payment/
│   ├── Inventory/
│   └── Notification/
├── config/
│   └── modules.php               # (Jika pakai Opsi B custom ringan)
├── resources/
│   ├── css/app.css               # Tailwind CSS v4 entry (@source scan ke app-modules)
│   └── js/
│       ├── app.tsx               # Inertia bootstrap + Module::Page resolver
│       └── Components/           # Shared UI components (Button, Modal, Layout, Sidebar)
└── bootstrap/
    └── providers.php             # Registrasi ServiceProvider (Laravel 11/12)
```

---

## 4. Blueprint Wiring Teknis (Laravel + Inertia + Tailwind v4)

### 4.1. Auto-Loader Modul (Jika Pakai Custom Ringan `config/modules.php`)
Setiap modul cukup didaftarkan di `config/modules.php` (atau otomatis lewat `internachi/modular`):
* **Routes:** load `Routes/web.php` (middleware `web`) dan `Routes/api.php` (middleware `api`, prefix `api`).
* **Migrations:** `$this->loadMigrationsFrom(...)` agar `php artisan migrate` membaca migrasi seluruh modul.
* **Policies & Events:** didaftarkan di masing-masing `<Module>ServiceProvider`.

### 4.2. Inertia.js Resolver untuk Halaman per Modul (`Module::Page`)
Di Controller modul mana pun, cukup render dengan format `NamaModul::NamaHalaman`:

```php
// app-modules/Catalog/Http/Controllers/ProductController.php
return Inertia::render('Catalog::ProductList', [
    'products' => $products,
]);
```

Di `resources/js/app.tsx` (React) atau `app.ts` (Vue), tambahkan resolver `import.meta.glob` Vite:

```ts
const appPages = import.meta.glob('./Pages/**/*.tsx');
const modulePages = import.meta.glob('../../app-modules/*/Resources/js/Pages/**/*.tsx');

resolve: async (name) => {
    if (name.includes('::')) {
        const [moduleName, pagePath] = name.split('::');
        const key = `../../app-modules/${moduleName}/Resources/js/Pages/${pagePath}.tsx`;
        const loader = modulePages[key];
        if (!loader) throw new Error(`Inertia page not found: ${key}`);
        return loader();
    }
    return appPages[`./Pages/${name}.tsx`]();
}
```

### 4.3. Tailwind CSS v4 Scanning ke Semua Modul
Di `resources/css/app.css`, cukup tambahkan direktif `@source` agar utility class Tailwind di dalam setiap modul otomatis ter-compile:

```css
@import "tailwindcss";
@source "../../app-modules/*/Resources/js/**/*.{tsx,ts,jsx,js,vue}";
@source "../../app-modules/*/Resources/views/**/*.blade.php";
```

### 4.4. Dynamic Sidebar / Menu Registry (Anti Merge Conflict)
Agar banyak developer tidak berebut mengedit 1 file `Sidebar.tsx` yang sama:
* Buat shared service `MenuRegistry` di `app/Support/MenuRegistry.php`.
* Masing-masing `<Module>ServiceProvider` mendaftarkan item menunya sendiri beserta `permission` dan `order`:
  ```php
  $menu->register(group: 'Commerce', item: [
      'label' => 'Produk & Katalog',
      'route' => 'catalog.products.index',
      'icon'  => 'package',
      'permission' => 'catalog.view',
      'order' => 10,
  ]);
  ```
* Middleware `HandleInertiaRequests` mem-filter menu berdasarkan hak akses user yang login, lalu mengirimnya ke frontend lewat shared props (`auth.menus`).
* **Alternatif Enterprise (DB-Driven):** Menu & permission juga bisa disinkronkan ke tabel database lewat command `php artisan module:sync-menus` agar bisa diatur langsung dari panel Admin tanpa deploy ulang.

### 4.5. Custom Generator `php artisan make:module {Name}`
Buat Artisan Command (`app/Console/Commands/MakeModule.php`) yang otomatis men-generate:
* Struktur folder standar modul (`Contracts`, `Database/Migrations`, `Events`, `Http/Controllers`, `Http/Requests`, `Models`, `Services`, `Resources/js/Pages`, `Routes`, `Providers`, `Tests`).
* Boilerplate `<Name>ServiceProvider.php`, `web.php`, `api.php`, dan 1 halaman contoh Inertia (`Index.tsx`).
* Registrasi otomatis ke `config/modules.php` (atau Composer path repo jika pakai `internachi/modular`).

---

## 5. Aturan Emas Batas Modul (Khusus E-Commerce Multi-Dev)

Agar Modular Monolith tidak berubah menjadi *Big Ball of Mud*:

1. **Dilarang Import Model Modul Lain Secara Langsung:**
   - ❌ Salah: Modul `Order` memanggil `AppModules\Inventory\Models\Stock::decrement(...)`.
   - ✅ Benar: Modul `Inventory` menyediakan `Contracts\InventoryGatewayInterface` (atau menerima Event `OrderPlaced`), lalu modul `Order` hanya memanggil Interface/Event tersebut.
2. **Komunikasi Antar-Modul Hanya Lewat 2 Jalur Resmi:**
   - **Synchronous (butuh balasan langsung):** `Contracts/<Module>GatewayInterface` + `DTO` (Readonly PHP class). Contoh: `Checkout` cek harga & stok ke `Catalog` & `Inventory`.
   - **Asynchronous / Decoupled (side effect):** Laravel Events + Listeners (ideal dengan Queue Redis). Contoh: `OrderPaid` → didengarkan oleh `Inventory` (kurangi stok permanen), `Notification` (kirim invoice email/WA), `Analytics` (catat omzet).
3. **Database Isolation Discipline:**
   - Setiap tabel diberi prefix modul (misal `cat_`, `cart_`, `ord_`, `pay_`, `inv_`).
   - Hindari `JOIN` langsung lintas modul pada query bisnis inti (boleh hanya di modul `Reporting` / read-model khusus).
   - Gunakan `id` (integer/UUID/ULID) sebagai referensi lintas modul tanpa FK ketat yang menghambat pemisahan di masa depan.
4. **Transaction & Concurrency Safety (Kritis di E-Commerce):**
   - Pengurangan stok (`Inventory`) dan pemrosesan webhook (`Payment`) wajib memakai `DB::transaction()` + `lockForUpdate()` + *idempotency key* agar aman dari race condition & double webhook.

---

## 6. Alur Kerja Tim Multi-Developer (Git & Code Review)

* **Branching:** `feature/<module-name>-<short-task>` (contoh: `feature/catalog-variant-filter`, `feature/payment-midtrans-webhook`).
* **Scope PR:** Idealnya 1 PR hanya menyentuh 1 folder `app-modules/<ModuleName>/` (kecuali perubahan `Contracts/` yang disepakati bersama).
* **Test per Modul:** Jalankan test spesifik modul dengan cepat:
  ```bash
  php artisan test app-modules/Checkout/Tests
  ```

---

## 7. Checklist Output yang Harus Dihasilkan AI Agent Setelah Discovery

Setelah user menjawab pertanyaan di Bagian 1, AI Agent harus menyusun:
1. **Domain Map & Tabel Modul** (daftar modul, tanggung jawab, prefix tabel, dan daftar event/contract antar-modul).
2. **Setup Base Project** (Laravel + Inertia + Tailwind v4 + Module Loader + `make:module` command + `MenuRegistry`).
3. **1 Modul Referensi End-to-End** (contoh: `Catalog`) lengkap dengan Migration, Model, Service, Controller, FormRequest, Inertia Page, dan Feature Test sebagai standar acuan seluruh tim developer.


## INI IQRO DAWG SUPER PENTING
1. https://sevalla.com/blog/building-modular-systems-laravel/
2. https://medium.com/@harryespant/exploring-modular-monolithic-architecture-a-laravel-developers-guide-with-an-e-commerce-example-0548668ec222
