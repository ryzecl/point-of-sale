# Setup & Deployment

Panduan menjalankan aplikasi POS di lokal (development) dan production, lengkap dengan penjelasan konfigurasinya.

> Package manager frontend **wajib Bun**. Jangan pakai `npm`, `npx`, `yarn`, atau `pnpm`.

---

## 1. Prasyarat

| Kebutuhan | Versi | Catatan |
|---|---|---|
| PHP | 8.3+ | Ekstensi: `mbstring`, `openssl`, `pdo_mysql` (atau `pdo_sqlite`), `fileinfo`, `gd`, `zip`, `xml`, `ctype`, `curl`, `bcmath` |
| Composer | 2.x | |
| Bun | terbaru | Pengganti Node.js + npm |
| Database | MySQL 8 / MariaDB 10.6+ (prod), SQLite (opsional untuk dev/test) | |
| Web server | Nginx / Apache (prod) | Laragon sudah menyediakan untuk lokal |

---

## 2. Development di Lokal

### 2.1 Langkah cepat

```bash
git clone https://github.com/ryzecl/point-of-sale.git
cd point-of-sale

composer install
cp .env.example .env          # Windows PowerShell: Copy-Item .env.example .env
php artisan key:generate

# Buat database dulu (mis. `point_of_sale` di phpMyAdmin/HeidiSQL), lalu atur .env (lihat 2.2)
php artisan migrate
php artisan db:seed --class=RolePermissionSeeder
php artisan storage:link

bun install
composer run dev
```

Alternatif satu perintah: `composer run setup` (install, copy `.env`, generate key, migrate, `bun install`, build). Setelah itu tetap jalankan seeder dan `storage:link` manual.

`composer run dev` menjalankan 3 proses sekaligus lewat `concurrently` (via Bun):

| Proses | Perintah | Fungsi |
|---|---|---|
| `server` | `php artisan serve` | Server Laravel di `http://127.0.0.1:8000` |
| `queue` | `php artisan queue:listen --tries=1` | Worker queue (`QUEUE_CONNECTION=database`) |
| `vite` | `bun run dev` | Hot reload React/Tailwind |

Kalau pakai Laragon, kamu bisa buka `http://point-of-sale.test` dan cukup menjalankan `bun run dev` saja.

### 2.2 Konfigurasi `.env` untuk lokal

```dotenv
APP_NAME="POS Saya"
APP_ENV=local
APP_DEBUG=true
APP_URL=http://point-of-sale.test      # atau http://127.0.0.1:8000

DB_CONNECTION=mysql
DB_HOST=127.0.0.1
DB_PORT=3306
DB_DATABASE=point_of_sale
DB_USERNAME=root
DB_PASSWORD=

SESSION_DRIVER=database
QUEUE_CONNECTION=database
CACHE_STORE=database
```

Penjelasan:

| Key | Arti |
|---|---|
| `APP_ENV` | `local` untuk dev, `production` untuk server asli. |
| `APP_DEBUG` | `true` menampilkan error detail. **Wajib `false` di production** (bocor path & kredensial). |
| `APP_URL` | URL dasar aplikasi. Dipakai untuk link QR meja, redirect Midtrans, dan URL asset. Harus sama dengan domain yang diakses. |
| `APP_KEY` | Kunci enkripsi. Dibuat via `php artisan key:generate`. **Jangan diganti setelah ada data**: secret di `app_settings` (mis. Server Key Midtrans) dienkripsi dengan key ini dan jadi tidak bisa dibaca kalau key berubah. |
| `DB_*` | Koneksi database. SQLite juga didukung (`DB_CONNECTION=sqlite`, file `database/database.sqlite`). |
| `SESSION_DRIVER=database` | Session disimpan di tabel `sessions`. Order guest di `/my-orders` memakai session ini. |
| `QUEUE_CONNECTION=database` | Queue memakai tabel `jobs`. Butuh worker berjalan. |
| `CACHE_STORE=database` | Cache (termasuk cache `app_settings.all`) disimpan di DB. Bisa diganti `redis` di production. |
| `SUPER_*`, `ADMIN_*` | Nama, email, password akun awal yang dibuat seeder. **Ganti password sebelum production.** |

### 2.3 Akun awal

Dibuat oleh `RolePermissionSeeder` dari nilai `.env`:

| Role | Email default | Password default |
|---|---|---|
| Super Admin | `superadmin@gmail.com` | `password` |
| Admin | `admin@gmail.com` | `password` |

Role Cashier dan Chef dibuat Super Admin/Admin lewat menu User Management.

### 2.4 Pembayaran Midtrans di lokal (opsional)

Ada dua cara menyimpan kredensial:

1. **Lewat aplikasi (disarankan)**: login Super Admin, menu **App Settings, Payment**. Isi Server Key & Client Key, pilih Sandbox/Production, klik **Test Connection**. Disimpan terenkripsi di tabel `app_settings`.
2. **Lewat `.env` (fallback)**: dipakai bila DB kosong.

```dotenv
MIDTRANS_SERVER_KEY=SB-Mid-server-xxxx
MIDTRANS_CLIENT_KEY=SB-Mid-client-xxxx
MIDTRANS_IS_PRODUCTION=false
MIDTRANS_SNAP_URL=https://app.sandbox.midtrans.com/snap/snap.js
```

Prioritas: **database > `.env`**. Mengosongkan input secret saat simpan **tidak** menghapus nilai lama; hapus butuh flag `clear_*` eksplisit (kembali ke `.env`).

Webhook Midtrans tidak bisa menjangkau `localhost`. Pakai tunnel (mis. `cloudflared tunnel --url http://127.0.0.1:8000` atau ngrok), lalu isi **Payment Notification URL** di dashboard Midtrans:

```
https://<domain-tunnel>/api/webhooks/payment/midtrans
```

(Endpoint lama `/api/webhook/midtrans` tetap didukung.)

### 2.5 Scheduler di lokal

Order online yang `pending` lebih dari 15 menit otomatis di-expire dan stoknya dikembalikan oleh `orders:expire-pending`, dijadwalkan tiap 5 menit. Di lokal jalankan di terminal terpisah:

```bash
php artisan schedule:work
```

### 2.6 Perintah verifikasi

```bash
bun run types:check     # TypeScript
bun run lint:check      # ESLint
bun run format:check    # Prettier
php artisan test        # PHPUnit/Pest
composer run lint:check # Pint (cek gaya PHP)
```

---

## 3. Production

Contoh untuk VPS Ubuntu + Nginx + PHP-FPM + MySQL. Prinsipnya sama di hosting lain.

### 3.1 Siapkan server

```bash
sudo apt install nginx mysql-server php8.3-fpm php8.3-{mysql,mbstring,xml,curl,gd,zip,bcmath} unzip git
curl -fsSL https://bun.sh/install | bash
# install composer sesuai https://getcomposer.org
```

Buat database dan user khusus (jangan pakai `root`):

```sql
CREATE DATABASE point_of_sale CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
CREATE USER 'pos'@'localhost' IDENTIFIED BY 'PASSWORD_KUAT';
GRANT ALL PRIVILEGES ON point_of_sale.* TO 'pos'@'localhost';
```

### 3.2 Deploy kode

```bash
cd /var/www
git clone https://github.com/ryzecl/point-of-sale.git
cd point-of-sale

composer install --no-dev --optimize-autoloader
cp .env.example .env
php artisan key:generate
# edit .env (lihat 3.3)

php artisan migrate --force
php artisan db:seed --class=RolePermissionSeeder --force
php artisan storage:link

bun install --frozen-lockfile
bun run build

sudo chown -R www-data:www-data storage bootstrap/cache
sudo chmod -R 775 storage bootstrap/cache
```

### 3.3 `.env` production

```dotenv
APP_NAME="Nama Toko"
APP_ENV=production
APP_DEBUG=false
APP_URL=https://pos.domainmu.com
APP_LOCALE=id

LOG_LEVEL=warning

DB_CONNECTION=mysql
DB_HOST=127.0.0.1
DB_PORT=3306
DB_DATABASE=point_of_sale
DB_USERNAME=pos
DB_PASSWORD=PASSWORD_KUAT

SESSION_DRIVER=database
SESSION_SECURE_COOKIE=true      # wajib bila pakai HTTPS
SESSION_ENCRYPT=true
QUEUE_CONNECTION=database
CACHE_STORE=database            # atau redis

SUPER_EMAIL="owner@domainmu.com"
SUPER_PASS="PASSWORD_KUAT_BARU"
ADMIN_EMAIL="admin@domainmu.com"
ADMIN_PASS="PASSWORD_KUAT_BARU"

# Midtrans production (atau isi lewat App Settings)
MIDTRANS_IS_PRODUCTION=true
MIDTRANS_SNAP_URL=https://app.midtrans.com/snap/snap.js
```

Penting:

- `APP_DEBUG=false` dan `APP_ENV=production`.
- Kredensial seeder (`SUPER_*`/`ADMIN_*`) dipakai saat seeding. Setelah login pertama, ganti password dari aplikasi.
- Untuk Midtrans production, pakai key **Production** (bukan `SB-`). Lebih aman diisi lewat **App Settings** daripada `.env`.
- Timezone sudah `Asia/Jakarta` di `config/app.php`. Jangan tambah offset manual.

### 3.4 Nginx

```nginx
server {
    listen 80;
    server_name pos.domainmu.com;
    root /var/www/point-of-sale/public;

    index index.php;
    charset utf-8;

    location / {
        try_files $uri $uri/ /index.php?$query_string;
    }

    location ~ \.php$ {
        fastcgi_pass unix:/var/run/php/php8.3-fpm.sock;
        fastcgi_param SCRIPT_FILENAME $realpath_root$fastcgi_script_name;
        include fastcgi_params;
    }

    location ~ /\.(?!well-known).* {
        deny all;
    }
}
```

Document root **harus** `public/`. Aktifkan HTTPS (mis. `sudo certbot --nginx -d pos.domainmu.com`). Midtrans webhook dan Snap butuh HTTPS.

### 3.5 Queue worker (Supervisor)

`/etc/supervisor/conf.d/pos-worker.conf`:

```ini
[program:pos-worker]
command=php /var/www/point-of-sale/artisan queue:work --sleep=3 --tries=3 --max-time=3600
directory=/var/www/point-of-sale
user=www-data
autostart=true
autorestart=true
stopasgroup=true
killasgroup=true
numprocs=1
redirect_stderr=true
stdout_logfile=/var/log/pos-worker.log
```

```bash
sudo supervisorctl reread && sudo supervisorctl update && sudo supervisorctl start pos-worker
```

Setelah tiap deploy: `php artisan queue:restart`.

### 3.6 Scheduler (cron)

Wajib, agar order pending kedaluwarsa otomatis dan stok kembali:

```cron
* * * * * cd /var/www/point-of-sale && php artisan schedule:run >> /dev/null 2>&1
```

### 3.7 Optimasi cache

Jalankan tiap deploy, setelah `.env` final:

```bash
php artisan optimize        # cache config, route, view, event
```

Jika mengubah `.env` setelahnya: `php artisan config:clear` lalu `php artisan optimize` lagi.

### 3.8 Konfigurasi di dalam aplikasi (setelah login Super Admin)

| Menu | Isi | Siapa |
|---|---|---|
| App Settings, Store | Nama toko, alamat, struk | Super Admin, Admin |
| App Settings, Tax | Pajak (disimpan beku di tiap order) | Super Admin, Admin |
| App Settings, Payment | Provider aktif (Midtrans / Manual QRIS), kredensial, Test Connection | **Super Admin saja** |
| App Settings, Feature Modules | Centang modul: `kitchen_workflow`, `sales_reports`, `online_ordering` | **Super Admin saja** |

Opsi modul **Online Ordering** (aktifkan modul dulu):

| Opsi | Default | Efek |
|---|---|---|
| `take_over_homepage` | ON | `/` menampilkan katalog; OFF menampilkan landing page. |
| `allow_open_storefront_checkout` | ON | OFF membuat `/` dan `/menu` jadi preview saja, order lewat `/menu/order` ditolak `403`. Cocok bila hanya menerima order via QR meja. |
| `require_table_pin` | OFF | Order wajib memasukkan PIN 4 digit harian. PIN dirotasi di `/online-ordering/tables`. |
| `require_online_payment` | OFF | Order storefront wajib pembayaran non-tunai. |

Rekomendasi bila hanya melayani dine-in: aktifkan `require_table_pin`, cetak QR meja dari `/online-ordering/tables`, dan tulis PIN hari ini di kasir.

### 3.9 Checklist go-live

- [ ] `APP_DEBUG=false`, `APP_ENV=production`, `APP_URL` benar (HTTPS)
- [ ] Password akun seeder sudah diganti
- [ ] `php artisan migrate --force`, seeder, `storage:link` sudah jalan
- [ ] `bun run build` sukses, folder `public/build` ada
- [ ] Permission `storage/` & `bootstrap/cache/` benar
- [ ] Queue worker (Supervisor) aktif
- [ ] Cron `schedule:run` terpasang
- [ ] Kredensial Midtrans Production + Test Connection OK
- [ ] URL webhook Midtrans: `https://domain/api/webhooks/payment/midtrans`
- [ ] Backup database terjadwal (`mysqldump` harian)
- [ ] `APP_KEY` dicadangkan di tempat aman

### 3.10 Update versi (deploy ulang)

```bash
cd /var/www/point-of-sale
git pull origin main
composer install --no-dev --optimize-autoloader
php artisan migrate --force
bun install --frozen-lockfile
bun run build
php artisan optimize
php artisan queue:restart
```

Untuk zero-downtime singkat: `php artisan down` sebelum langkah di atas, lalu `php artisan up`.

---

## 4. Troubleshooting

| Gejala | Penyebab & solusi |
|---|---|
| Halaman putih / `Vite manifest not found` | Belum `bun run build` (prod) atau `bun run dev` mati (lokal). |
| `No application encryption key` | Jalankan `php artisan key:generate`. |
| Gambar/QRIS tidak tampil | Jalankan `php artisan storage:link`. |
| Setting Midtrans tidak terbaca setelah ganti `APP_KEY` | Secret terenkripsi tidak bisa didekripsi. Isi ulang di App Settings. |
| Menu/permission baru tidak muncul | `php artisan db:seed --class=RolePermissionSeeder` lalu `php artisan optimize:clear`. |
| Perubahan `.env` tidak berlaku | `php artisan config:clear` (atau `optimize` ulang). |
| Order pending tidak kedaluwarsa | Scheduler belum jalan (`schedule:work` lokal, cron di prod). |
| Webhook Midtrans `403` | Signature key tidak cocok: pastikan Server Key & mode (sandbox/production) benar. |
| Modul Online Ordering `404` | Modul belum dicentang di App Settings, Feature Modules. |

Dokumen terkait: [AGENTS.md](../AGENTS.md), [README.md](../README.md), [DESIGN.md](../DESIGN.md).
