# Online Ordering

Modul ini menangani katalog pelanggan, pesanan mandiri, dan QR meja sebagai modul terisolasi (`OnlineOrdering`). Super Admin mengaktifkannya di **App Settings → Feature Modules**. Ketika modul dimatikan, rute modul mengembalikan 404 dan halaman utama kembali ke landing page POS.

## Peta halaman

Halaman React berada di [Resources/js/Pages](Resources/js/Pages) dan dirender lewat namespace Inertia `OnlineOrdering::*`. Controller berada di [Http/Controllers](Http/Controllers). Lihat [rute publik](Routes/public.php) dan [rute staf](Routes/admin.php) untuk middleware dan nama rute.

| URL | Controller atau handler | Halaman React |
| --- | --- | --- |
| `/` | `HomeController` menampilkan [landing POS](../../../resources/js/pages/landing/Index.tsx) secara default dengan tautan **Menu** dan drawer keranjang/riwayat pesanan (via `StorefrontHomePropsProvider`), atau katalog jika opsi `take_over_homepage` diaktifkan | Landing POS atau `OnlineOrdering::public/catalog/Index` |
| `/menu` | `Storefront/CatalogController` | `OnlineOrdering::public/catalog/Index` |
| `/order/{token}` | `Storefront/TableMenuController` | `OnlineOrdering::public/table-menu/Index` |
| `/checkout` | `Storefront/CheckoutController` | `OnlineOrdering::public/checkout/Index` |
| `/my-orders` | `Storefront/GuestOrderController@index` | `OnlineOrdering::public/orders/Index` |
| `/my-orders/{id}` dan `/my-orders/{id}/success` | `Storefront/GuestOrderController` | `OnlineOrdering::public/orders/Show` |
| `/online-ordering/tables` | `Admin/TableTokenController` | `OnlineOrdering::admin/tables/Index` |

## Batas modul (Contracts, DTO, Events)

- Modul ini **tidak mengimpor** `App\Models\*`, `App\Services\*`, atau `App\Http\Resources\*` secara langsung (diuji otomatis oleh [ModuleBoundaryTest](Tests/ModuleBoundaryTest.php)).
- Komunikasi sinkron ke Core memakai kontrak di `app/Contracts/`: `CatalogGateway`, `OrderingGateway`, `AppSettingsStore`, dan `TransactionalMailer` dengan DTO readonly di `app/DTOs/`.
- Komunikasi asinkron memakai domain event Core (`OrderPlaced`, `OrderPaid`, `OrderStatusChanged`) yang didengarkan oleh [SendGuestOrderEmailListener](Listeners/SendGuestOrderEmailListener.php).
- Model internal (`GuestPurchase`, `TableToken`) berada di [Models](Models), migrasi di [Database/Migrations](Database/Migrations) (tanpa foreign key lintas modul ke `orders`), template email Blade di [Resources/views/mail](Resources/views/mail) (`online-ordering::mail.*`), dan test modul di [Tests](Tests).

## Pembagian tanggung jawab frontend

- Komponen lintas halaman berada di `Resources/js/Components/`, hook di `Resources/js/Hooks/`, dan layout di `Resources/js/Layouts/StorefrontLayout.tsx`. Pemilihan layout Inertia mengikuti awalan `OnlineOrdering::public/` di [app.tsx](../../../resources/js/app.tsx).
- [usePublicCart](Resources/js/Hooks/use-public-cart.ts) menyimpan keranjang di `sessionStorage`, terpisah untuk katalog umum dan tiap token meja. PIN dan informasi pembayaran tidak disimpan di keranjang.
- Checkout meminta data terbaru dengan `items[]` dan parameter opsional `table` berisi token QR. Server mengembalikan `requestedItemIds` dan item aktif. [PublicOrderingSettings](Services/PublicOrderingSettings.php) menyatukan aturan checkout, PIN, dan metode pembayaran.
- `POST /menu/order` dan `POST /order/{token}` memvalidasi lalu memanggil [SubmitPublicOrder](Actions/SubmitPublicOrder.php) yang berkomunikasi ke Core lewat `OrderingGateway`.
- [GuestOrderHistory](Services/GuestOrderHistory.php) mengaitkan UUID dengan ID pesanan di sesi Laravel setelah pesanan berhasil dibuat. [GuestOrderResource](Http/Resources/GuestOrderResource.php) membatasi kolom yang dikirim ke pelanggan dari DTO `OrderSummaryData`/`OrderDetailData`.
- Email checkout disimpan terenkripsi di `guest_purchases`; kunci pencarian disimpan sebagai HMAC. OTP berumur pendek dikirim lewat queue terenkripsi.

## Pengujian dan operasi

Gunakan penyimpanan sesi di server dan cache yang mendukung penguncian atomik, misalnya driver database. Jalankan scheduler Laravel agar pesanan pending kedaluwarsa sesuai [jadwal](../../../routes/console.php).
Saat deploy pertama kali, jalankan `php artisan migrate` (migrasi modul dimuat otomatis lewat `OnlineOrderingServiceProvider::loadMigrationsFrom`).

```sh
php artisan test app/Modules/OnlineOrdering/Tests
php artisan test --filter="ModuleSystemTest|OrderTest|MidtransWebhookTest"
bun run types:check
bun run lint:check
bun run build
```
