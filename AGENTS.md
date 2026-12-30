# AGENTS.md

Context guide for AI coding agents working on this **Point of Sale (POS)** application. Read this file first before modifying code.

## 1. Tech Stack & Package Manager

- **Backend**: Laravel 13, PHP 8.3+, Spatie Laravel Permission v7, Maatwebsite Excel v3.1, Midtrans PHP SDK.
- **Frontend**: Inertia.js v3, React 19, TypeScript, Tailwind CSS v4 (OKLCH CSS variables), shadcn/ui (`new-york`), Recharts v3.8.1 (via shadcn/ui `chart.tsx`), Lucide icons.
- **Package Manager (STRICT)**: Always use **Bun** (`bun`, `bun run`, `bun install`, `bun add`, `bun x`). **Never** use `npm`, `npx`, `yarn`, or `pnpm` unless explicitly instructed by the user.
- **Database**: MySQL in production/Laragon, SQLite supported in tests (`DashboardService` and `ReportService` handle both drivers).
- **Timezone**: `config/app.php` uses `Asia/Jakarta`. Do **not** manually add `+7 hours` or `CONVERT_TZ` in queries.

## 2. Architecture: Hybrid Modular Monolith

Core POS features live in `app/`; optional toggleable feature modules live in `app/Modules/<Name>/`.

### Core Kernel (`app/`)
- `app/Enums/`: `OrderStatus`, `PermissionName`.
- `app/Models/`: `User`, `Role`, `Category`, `Item`, `Order`, `OrderItem`, `AppSetting`, `Discount`, `TableToken`.
- `app/Services/`: `OrderService`, `ItemService`, `DashboardService`, `ReportService`, `SettingService`.
- `app/Services/Payment/`: Versatile payment gateway layer (see Section 3).
- `app/Support/Modules/`: `ModuleDefinition`, `ModuleRegistry`, `MenuItemDefinition`, `MenuRegistry`.
- `app/Http/Middleware/`: `HandleInertiaRequests` (shares `name`, `appSettings`, `navigation`, `auth`, `flash`), `EnsureModuleEnabled` (alias `module:<key>`).

### Module System (`app/Modules/` + `config/modules.php`)
- `app/Providers/ModuleServiceProvider.php` (registered in `bootstrap/providers.php`) registers:
  - Singletons `ModuleRegistry` and `MenuRegistry`.
  - Core modules: `core_pos` (locked ON), `kitchen_workflow` (default ON), `sales_reports` (default ON).
  - Core sidebar menu items into `MenuRegistry`.
  - Every provider listed in `config/modules.php` (`providers`).
- Module on/off state is stored in `app_settings` (`module.<key>.enabled`). Disabled modules hide their sidebar items and return `404` via `middleware('module:<key>')`.
- Scaffold a new module with:
  ```bash
  php artisan make:module Discounts --key=discounts --description="Promo and voucher rules"
  ```
  Then register its ServiceProvider in `config/modules.php`.

### Active Optional Module: `app/Modules/OnlineOrdering/`
- Uses existing `TableToken` model (`table_tokens` table) and registers `StorefrontHomeHandler` (via `app/Support/Modules/Contracts/HomePageHandler.php`) into `ModuleRegistry` so `HomeController` dynamically switches `GET /` without tight coupling.
- **Default state**: disabled (`defaultEnabled: false`), toggleable by Super Admin under **App Settings -> Feature Modules**.
- **Module options** (stored under `module.online_ordering.<option>`):
  - `take_over_homepage` (default `true`): `GET /` renders `PublicStorefront.tsx` when ON; stays `welcome.tsx` with link to `/menu` when OFF.
  - `allow_open_storefront_checkout` (default `true`): when OFF, `/` and `/menu` become read-only menu previews and `POST /menu/order` returns `403`.
  - `require_table_pin` (default `false`): requires today's 4-digit store PIN (`StorePinService`, rotatable at `/online-ordering/tables`) for public orders.
  - `require_online_payment` (default `false`): requires non-cash payment for storefront orders (`/` and `/menu`).
- **Anti-abuse**: Public order POST routes use `throttle:5,1`; `MidtransGateway` sets 15-minute Snap expiry; `php artisan orders:expire-pending --minutes=15` is scheduled every 5 minutes in `routes/console.php`.
- Routes (wrapped in `middleware(['web', 'module:online_ordering'])`):
  - Admin/Cashier (`auth`, `verified`, `permission:pos.access`): `/online-ordering/tables` (`Tables.tsx`, supports permanent `expires_at = null` tokens, printable QR cards, regeneration, and daily PIN rotation).
  - Public storefront: `GET /menu`, `POST /menu/order` (`throttle:5,1`, `PublicStorefront.tsx`, standalone `layout: null`).
  - Public QR table: `GET /order/{token}`, `POST /order/{token}` (`throttle:5,1`, `PublicMenu.tsx`, standalone `layout: null`).

## 3. Core Subsystems & Invariants (Do Not Break)

### App Settings (`app/Services/SettingService.php`)
- Key-value storage in `app_settings` (`group`, `key`, `value`, `is_encrypted`), cached via `Cache::rememberForever('app_settings.all', ...)` and invalidated on every write.
- Guards pre-migration boots with `Schema::hasTable('app_settings')`.
- Secret keys (`ENCRYPTED_KEYS`, e.g. `payment.midtrans.server_key`) are encrypted with `Crypt::encryptString()`.
  - Never send plain secrets to Inertia/React. Admin UI receives masked values (`••••••••1234`) and source (`database` / `env` / `none`).
  - Blank secret input on save **preserves** the existing DB secret; deleting requires explicit `clear_*` flag (falls back to `.env`).
- Public non-secret settings (`store`, `tax`, `payment`, `modules`) are shared globally via `HandleInertiaRequests` under `appSettings`.

### Versatile Payment Gateway (`app/Services/Payment/`)
- **Contract**: `PaymentGatewayContract` (`createPayment`, `parseWebhook`, `getClientConfig`, `testConnection`).
- **Manager**: `PaymentGatewayManager` resolves active driver from `payment.active_provider`. Register new providers (Xendit, Stripe, etc.) via `PaymentGatewayManager::extend($key, $resolver)`.
- **Built-in Drivers**:
  - `MidtransGateway` (`snap_popup`): dynamic credentials from `SettingService` (fallback `config/midtrans.php`), SHA512 `signature_key` verification (`PaymentWebhookSignatureException` -> HTTP `403`), and `testConnection()`.
  - `ManualQrisGateway` (`qr_display`): static store QRIS image uploaded to `public` disk + manual confirmation on Orders.
- **Webhooks**: `PaymentWebhookController` handles `POST /api/webhooks/payment/{provider}` (unknown provider -> `404`) and preserves legacy `POST /api/webhook/midtrans`.
- **Checkout Flows** handled by `resources/js/pages/cashier/Index.tsx`: `snap_popup`, `redirect_url`, `qr_display`, and cash `SuccessDialog`.

### Orders & Concurrency (`app/Services/OrderService.php`)
- Stock deduction uses `DB::transaction()` + `Item::where('is_active', true)->lockForUpdate()`.
- Tax rate is read from `SettingService` and **frozen** on `orders.tax_rate` so future tax changes never rewrite historical orders.
- Payment initialization failure cancels the order and restores stock automatically.
- `handlePaymentWebhook()` is idempotent on already-paid and already-cancelled orders so duplicate webhooks never double-restore stock.
- `createPublicOrder()` (used by `OnlineOrdering`) **always** creates orders as `OrderStatus::PENDING` and computes prices/taxes from the database. Guests can never self-settle.
- `kitchen_workflow` toggle:
  - ON: `Pending -> Settlement -> Cooked -> Served` (Chef marks `Cooked`, Cashier/Admin marks `Served`).
  - OFF: `Pending -> Settlement -> Served` (Cashier/Admin advances paid orders directly to `Served`).

### Faceted Stats & Stock Definitions
- **Order Management** (`OrderController::index`): computes `stats` from clean `Order::query()` (no eager loads) excluding `status` (`Arr::except($filters, ['status'])`). Card order matches lifecycle: `Total Orders -> Pending -> Settled -> (Cooked if enabled or >0) -> Served -> Cancelled`. `Cancelled` card uses `cancel,expire` synced with `OrderFiltersBar` / `OrderFilter`.
- **Menu Management** (`ItemController::index` + `ItemService`): computes `stats` from clean `Item::query()` excluding `is_active`, `is_low_stock`, and `stock_status`.
- **Canonical Stock Definitions** (shared across Dashboard, ItemService, and Menu cards):
  - `available`: `stock > 0`
  - `low_stock`: `stock > 0 AND stock <= min_stock`
  - `out_of_stock`: `stock <= 0`
- Blank `is_active=` query params must **not** filter records (`($filters['is_active'] ?? '') !== ''`).

### RBAC (`app/Enums/PermissionName.php`)
- Spatie Permission with `super_admin` bypass via `Gate::before` in `AppServiceProvider`.
- `setting.store.manage`: Super Admin & Admin (store/receipt identity, tax rules, cashier rules).
- `setting.payment.manage` & `setting.modules.manage`: **Super Admin only** (filtered from `all_permissions` in `RoleController` and rejected in `RoleStoreRequest` for non-Super Admins).

### Dashboard Analytics (`DashboardService` + shadcn/ui Charts)
- Periods supported: `daily`, `weekly`, `monthly`, `yearly` (`Order::paid()`).
- Charts use `resources/js/components/ui/chart.tsx` (`ChartContainer`, `ChartTooltip`, `ChartTooltipContent`) with `recharts@3.8.1`.
- Reference Tailwind v4 OKLCH tokens directly as `var(--chart-1)` / `var(--chart-2)` (never wrap in `hsl(...)`).
- Donut chart percentages are computed from **revenue (`total`)** to match slice angles.

## 4. UI, Design & Lint Guardrails

- Read `DESIGN.md` before UI edits:
  - Internal app / back-office: `ENERGY 1 / RHYTHM 2 / MOTION 1`.
  - Public landing (`resources/js/pages/welcome.tsx`): `ENERGY 2 / RHYTHM 3 / MOTION 2` (Bahasa Indonesia + interactive POS demo).
- Never modify `resources/js/components/ui/*` primitives just to restyle one page.
- Light & Dark modes must both pass WCAG AA contrast:
  - On `bg-muted`, use `text-zinc-600 dark:text-zinc-300` (not `text-muted-foreground`, which is `4.34:1` in Light Mode).
  - For white text on emerald buttons, use `bg-emerald-700 hover:bg-emerald-800` (`5.48:1`), never `emerald-500`.
- `eslint.config.js` enforces:
  - `curly: ['error', 'all']` (braces required on all control statements).
  - Blank lines **before and after** `if`, `return`, `for`, `while`, `do`, `switch`, `try`, `throw`.
  - Alphabetical `import/order` and separate `import type`.
  - React Hooks Compiler rules (no synchronous `setState` inside `useEffect`).
- Avoid `transition-all` (use `transition-colors`, `transition-transform`, `transition-opacity`) and avoid em dashes in UI copy.

## 5. Key Commands & Verification

### Frontend (Bun)
```bash
bun run dev
bun run types:check
bun run lint:check
bun run format:check
bun run build
```

### Backend (Laravel / Artisan)
```bash
composer dump-autoload
php artisan migrate
php artisan db:seed --class=RolePermissionSeeder
php artisan storage:link
php artisan optimize:clear
php artisan test
```

### Syntax Check (when `vendor/` is unavailable)
```bash
php -l path/to/file.php
```

### Feature Test Suites (`tests/Feature/`)
- `OrderTest.php` (offline cash/transfer, dynamic tax, manual QRIS, stock lock/restore, RBAC status transitions, faceted stats)
- `MidtransWebhookTest.php` (generic + legacy routes, SHA512 signature verification, idempotency, stock restore)
- `AppSettingTest.php` (RBAC, encrypted secret storage, blank-input preservation, `.env` fallback)
- `ModuleSystemTest.php` (Super Admin toggle RBAC, 404 gate on disabled modules, `kitchen_workflow` bypass, `OnlineOrdering` table link + public pending order flow)
- `ItemFilterStatsTest.php` (faceted item stats, `low_stock` vs `out_of_stock` separation, blank `is_active`)
- `DashboardTest.php`, `ReportTest.php`

### Further Documentation
- `DESIGN.md` — design tokens, typography, accessibility, and motion rules.
- `README.md` — project overview and local setup.
- `docs/analytics_documentation.md` — dashboard analytics & shadcn/ui charts.
- `docs/dokumentasi.md` & `docs/implementasi.md` — RBAC design references.
