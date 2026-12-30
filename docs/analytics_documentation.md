# Dokumentasi Fitur Analytics Dashboard POS

Fitur ini menyediakan visualisasi data transaksi untuk membantu pemilik usaha memantau performa penjualan, tren pendapatan, metode pembayaran, produk terlaris, dan status stok.

## 1. Arsitektur Alur Data

```mermaid
graph TD
    A["Dashboard Page (dashboard.tsx)"] -->|useDashboardChart| B["GET /dashboard/chart-data"]
    B --> C["DashboardController"]
    C --> D["DashboardService"]
    D --> E["Database (orders, order_items, items)"]
    E --> D
    D -->|JSON Response| B
    B -->|state data| A
    A -->|render| F["shadcn/ui Charts (Recharts v3)"]
```

---

## 2. Logika Backend (`app/Services/DashboardService.php`)

### Endpoint Utama
`GET /dashboard/chart-data` (dilindungi middleware `permission:dashboard.view`).

### Parameter Request
| Param | Deskripsi | Default |
|-------|-----------|---------|
| `period` | Granularitas data (`daily`, `weekly`, `monthly`, `yearly`) | `daily` |
| `date` | Tanggal acuan untuk periode standar (`YYYY-MM-DD`) | `today` |

### Catatan Timezone & Database Driver
- Aplikasi sudah memakai timezone `Asia/Jakarta` di `config/app.php`. Query **tidak** melakukan konversi `+7 hours` / `CONVERT_TZ` ganda.
- Mendukung driver **MySQL** (`HOUR`, `DAY`, `MONTH`, `DATE`) dan **SQLite** (`CAST(strftime(...) AS INTEGER)`).
- Semua metrik omzet memakai scope `Order::paid()` agar konsisten antara KPI dan chart.

### Aggregasi Data
1. **Trend Data (`trendData`)**: Mengelompokkan transaksi lunas per jam (`daily`), hari (`weekly` / `monthly`), atau bulan (`yearly`) dengan `fillTimeSlots` agar slot waktu kosong tetap tampil sebagai `0`.
2. **Payment Distribution (`paymentDistribution`)**: `SUM(grand_total)` dan `COUNT(*)` per `payment_method`.
3. **Top Selling Items (`topItems`)**: Join `order_items`, `orders`, dan `items`, diurutkan berdasarkan `SUM(quantity)` tertinggi (limit 5).
4. **Recent Orders (`recentOrders`)**: 5 transaksi terbaru lintas status (dapat diklik ke `/orders/{id}`).
5. **Summary (`summary`)**: `totalRevenue`, `totalOrders`, `avgOrderValue` untuk periode aktif.
6. **Meta (`meta`)**: `period`, `date`, `from`, `to`, `rangeStart`, `rangeEnd`.

### Definisi Alert Stok (`getBasicStats`)
Definisi ini disamakan dengan **Menu Management** (`ItemService`):
- `lowStockCount`: `stock > 0 AND stock <= min_stock`
- `outOfStockCount`: `stock = 0`

---

## 3. Logika Frontend (`resources/js/components/ui/chart.tsx` & `charts/*`)

Seluruh grafik memakai primitif **shadcn/ui Charts** (`ChartContainer`, `ChartTooltip`, `ChartTooltipContent`) di atas **Recharts v3** dan token OKLCH Tailwind v4 (`var(--chart-1)`, `var(--chart-2)`, `var(--chart-3)`).

- **Dashboard Header Bar** (`resources/js/pages/dashboard.tsx`):
  - Menampilkan judul, rentang tanggal aktif (`meta.from` to `meta.to`), period switcher terpadu (`Today` / `This Week` / `This Month` / `This Year`), tombol refresh, dan shortcut `Open Cashier`.
  - Alert **Low Stock** dan **Out of Stock** mengarah langsung ke `/items?stock_status=low_stock` dan `/items?stock_status=out_of_stock`.
- **Revenue & Orders Trend** (`revenue-trend-chart.tsx`):
  - Interactive Area Chart dengan tab switcher `Revenue` / `Orders` di header, menampilkan total masing-masing secara langsung (`tabular-nums`).
- **Payment Methods** (`payment-distribution-chart.tsx`):
  - Donut with Text (total `Paid Orders` di tengah donut).
  - Persentase share dihitung dari **revenue (`total`)** agar konsisten dengan porsi potongan donut, dilengkapi nominal rupiah dan jumlah transaksi (`trx`).
- **Top Selling Items** (`top-items-list.tsx`):
  - Menampilkan bar proporsi horizontal terhadap item pendapatan tertinggi dan link `Full Report` (otomatis disembunyikan bila modul `sales_reports` nonaktif).
- **Recent Order Activities** (`recent-orders-list.tsx`):
  - Setiap baris dapat diklik menuju `/orders/{id}` dan dilengkapi link `View all` ke `/orders`.
- **Loading & Empty State**:
  - Memakai `<Skeleton>` yang sesuai dimensi konten serta empty state deskriptif dengan aksi lanjut.

---

## 4. Custom Hook (`resources/js/hooks/use-dashboard-chart.ts`)
- Mengelola state `period`, `date`, `data`, `loading`, dan `error`.
- Memakai `AbortController` untuk mencegah race condition saat filter diganti cepat.
- Menyediakan fungsi `refetch()` untuk tombol Refresh dan Retry saat gagal memuat.
