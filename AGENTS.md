# AGENTS.md

Context guide for AI coding agents working on this **Point of Sale (POS)** application. Read this file first before modifying code.

## 1. Tech Stack & Package Manager

- **Backend**: Laravel 13, PHP 8.3+, Spatie Laravel Permission v7, Maatwebsite Excel v3.1, Midtrans PHP SDK.
- **Frontend**: Inertia.js v3, React 19, TypeScript, Tailwind CSS v4 (OKLCH CSS variables), shadcn/ui (`new-york`), Recharts v3.8.1 (via shadcn/ui `chart.tsx`), Lucide icons.
- **Package Manager (STRICT)**: Always use **Bun** (`bun`, `bun run`, `bun install`, `bun add`, `bun x`). **Never** use `npm`, `npx`, `yarn`, or `pnpm` unless explicitly instructed by the user.
- **Database**: MySQL in production/Laragon, SQLite supported in tests (`DashboardService` and `ReportService` handle both drivers).
- **Timezone**: `config/app.php` uses `Asia/Jakarta`. Do **not** manually add `+7 hours` or `CONVERT_TZ` in queries.

## 2. Architecture: Full Modular Monolith

The app follows `MODULAR-MONOLITH.md`: `app/` holds only the Shared Kernel (Auth/Fortify/Profile, `User`, `Role`, Landing, Module Engine, shared `Contracts/`, `DTOs/`, `Enums/`, `Events/`); all business domains live under `app/Modules/<Name>/`.

### Shared Kernel (`app/`)
- `app/Enums/`: `OrderStatus`, `PermissionName`, `PaymentFlow`, `NormalizedWebhookStatus`.
- `app/Contracts/`: `AppSettingsStore`, `CatalogGateway`, `DiscountGateway`, `OrderingGateway`, `PaymentGateway`, `TransactionalMailer`.
- `app/DTOs/`: Readonly DTOs under `Catalog/`, `Discount/`, `Ordering/`, and `Payment/`.
- `app/Events/`: Domain events `OrderPlaced`, `OrderPaid`, `OrderStatusChanged` (dispatched `DB::afterCommit`).
- `app/Models/`: `User`, `Role`.
- `app/Support/Modules/`: `ModuleDefinition`, `ModuleRegistry` (includes Inertia namespace & Vite entry resolver), `MenuItemDefinition`, `MenuRegistry`.
- `app/Http/Middleware/`: `HandleInertiaRequests` (shares `name`, `appSettings`, `navigation`, `auth`, `flash`), `EnsureModuleEnabled` (alias `module:<key>`).

### Module System (`app/Modules/` + `config/modules.php`)
- `app/Providers/ModuleServiceProvider.php` (registered in `bootstrap/providers.php`) registers `ModuleRegistry`, `MenuRegistry`, `afterResolving('inertia.view-finder', ...)`, and every provider listed in `config/modules.php` during `register()` so contract bindings exist before any `boot()`.
- Each module owns its Models, Migrations (`loadMigrationsFrom`), Services, Controllers, Requests, Resources, Views (`loadViewsFrom`), Inertia React pages (`<Module>::*`), Routes (`loadRoutesFrom`), and Tests (`app/Modules/*/Tests`).
- **Strict Boundary Rule**: No module may import classes from another module `App\Modules\<Other>\*` (enforced by `tests/Feature/ModuleSystemTest.php`). All cross-module calls go through `App\Contracts\*`, `App\DTOs\*`, `App\Enums\*`, and `App\Events\*`.
- Active modules in `config/modules.php`:
  - `Settings` (`Settings::Index`): `AppSetting`, `SettingService`, `EmailManager`, `AppSettingController`, `EmailSettingsController`. Binds `AppSettingsStore` & `TransactionalMailer`.
  - `AccessControl` (`AccessControl::users/*`, `AccessControl::roles/*`): `UserService`, `UserController`, `RoleController`.
  - `Catalog` (`Catalog::items/*`, `Catalog::categories/*`): `Category`, `Item`, `Discount`, `ItemService`, `CoreCatalogGateway`, `ItemFactory`, `CategorySeeder`, `ItemSeeder`. Binds `CatalogGateway`.
  - `Discounts` (`Discounts::admin/Index`): `Coupon`, `CouponRedemption`, `CouponService`, `CoreDiscountGateway`, `ConfirmCouponRedemptionListener`, `CouponController`, `CouponPreviewController`. Binds `DiscountGateway`; registers toggleable `discounts`.
  - `Payment`: `PaymentGatewayContract`, `PaymentGatewayManager`, `MidtransGateway`, `ManualQrisGateway`, `PaymentWebhookController`, `Routes/api.php`. Binds `PaymentGateway`.
  - `Order` (`Order::cashier/Index`, `Order::orders/*`): `Order`, `OrderItem`, `OrderService`, `CoreOrderingGateway`, `ExpirePendingOrdersCommand`, `OfflineOrderController`, `OrderController`. Binds `OrderingGateway`; registers toggleable `kitchen_workflow`.
  - `CashManagement` (`CashManagement::Index`): `CashRegister`, `CashShift`, `CashMovement`, `CashDrawerService`; one locked-on `Register Utama`, shift opening/closing, cash in/out ledger, and daily closing summary. Binds `CashDrawerGateway`.
  - `Reporting` (`Reporting::dashboard/Index`, `Reporting::sales/Index`): read-model `DashboardService`, `ReportService`, `SalesExport` (`reporting::exports.sales`). Registers toggleable `sales_reports`.
  - `OnlineOrdering` (`OnlineOrdering::*`): strictly isolated public storefront, checkout, QR table ordering, guest history, and email notifications. Registers `online_ordering`, `StorefrontHomeHandler` (`take_over_homepage` defaults to `false`), and `StorefrontHomePropsProvider` (supplies `Menu` link and session-scoped cart/order history drawer on `landing/Index`).
- `resources/js/app.tsx` resolves both core `./pages/**/*.tsx` and module `../../app/Modules/*/Resources/js/Pages/**/*.tsx` via `import.meta.glob`, and `resources/css/app.css` includes `@source` directives scanning `app/Modules/*/Resources/`.
- `phpunit.xml` includes a `Modules` testsuite for `app/Modules/*/Tests`.
- Scaffold a new module with:
  ```bash
  php artisan make:module Discounts --key=discounts --description="Promo and voucher rules"
  ```
  Then register its ServiceProvider in `config/modules.php`.

## 3. Core Subsystems & Invariants (Do Not Break)

### App Settings (`app/Modules/Settings/Services/SettingService.php`)
- Key-value storage in `app_settings` (`group`, `key`, `value`, `is_encrypted`), cached via `Cache::rememberForever('app_settings.all', ...)` and invalidated on every write.
- Guards pre-migration boots with `Schema::hasTable('app_settings')`.
- Secret keys (`ENCRYPTED_KEYS`, e.g. `payment.midtrans.server_key`) are encrypted with `Crypt::encryptString()`.
  - Never send plain secrets to Inertia/React. Admin UI receives masked values (`••••••••1234`) and source (`database` / `env` / `none`).
  - Blank secret input on save **preserves** the existing DB secret; deleting requires explicit `clear_*` flag (falls back to `.env`).
- Public non-secret settings (`store`, `tax`, `payment`, `modules`) are shared globally via `HandleInertiaRequests` under `appSettings`.

### Versatile Payment Gateway (`app/Modules/Payment/`)
- **Contract**: `PaymentGatewayContract` (internal driver contract: `createPayment(PaymentOrderData)`, `parseWebhook`, `getClientConfig`, `testConnection`). Cross-module callers use `App\Contracts\PaymentGateway`.
- **Manager**: `PaymentGatewayManager` resolves active driver from `payment.active_provider`. Register new providers (Xendit, Stripe, etc.) via `PaymentGatewayManager::extend($key, $resolver)`.
- **Built-in Drivers**:
  - `MidtransGateway` (`snap_popup`): dynamic credentials from `AppSettingsStore` (fallback `config/midtrans.php`), SHA512 `signature_key` verification (`PaymentWebhookSignatureException` -> HTTP `403`), and `testConnection()`.
  - `ManualQrisGateway` (`qr_display`): static store QRIS image uploaded to `public` disk + manual confirmation on Orders.
- **Webhooks**: `PaymentWebhookController` handles `POST /api/webhooks/payment/{provider}` (unknown provider -> `404`) and preserves legacy `POST /api/webhook/midtrans`, delegating to `App\Contracts\OrderingGateway::handlePaymentWebhook()`.
- **Checkout Flows** handled by `app/Modules/Order/Resources/js/Pages/cashier/Index.tsx`: `snap_popup`, `redirect_url`, `qr_display`, and cash `SuccessDialog`.

### Orders & Concurrency (`app/Modules/Order/Services/OrderService.php`)
- Stock deduction and restoration delegate to `App\Contracts\CatalogGateway` (`reserveAndDeductStock` / `restoreStock`) inside `DB::transaction()` with `lockForUpdate()`.
- Payment initialization delegates to `App\Contracts\PaymentGateway` using `App\DTOs\Payment\PaymentOrderData`.
- Tax rate is read from `AppSettingsStore` and **frozen** on `orders.tax_rate` so future tax changes never rewrite historical orders.
- Payment initialization failure cancels the order and restores stock automatically (without emitting cancellation events).
- `handlePaymentWebhook()` is idempotent on already-paid and already-cancelled orders so duplicate webhooks never double-restore stock.
- `createPublicOrder()` (used by `OnlineOrdering` via `OrderingGateway`) **always** creates orders as `OrderStatus::PENDING` and computes prices/taxes from the database. Guests can never self-settle.
- Cashier cash payments require an open `CashManagement` shift. `OrderService` records one idempotent cash-sale movement in the same transaction as the paid order; transfer/QRIS never change drawer cash. `paid_at` records payment time and legacy report rows fall back to `created_at`.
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

### Dashboard Analytics (`app/Modules/Reporting/Services/DashboardService.php` + shadcn/ui Charts)
- Pure read-model queries via `DB::table(...)` respecting `->whereNull('deleted_at')` on soft-deleted tables (`orders`, `order_items`, `items`).
- Periods supported: `daily`, `weekly`, `monthly`, `yearly` (paid statuses from `OrderStatus::paidStatuses()`).
- Charts use `resources/js/components/ui/chart.tsx` (`ChartContainer`, `ChartTooltip`, `ChartTooltipContent`) with `recharts@3.8.1`.
- Reference Tailwind v4 OKLCH tokens directly as `var(--chart-1)` / `var(--chart-2)` (never wrap in `hsl(...)`).
- Donut chart percentages are computed from **revenue (`total`)** to match slice angles.

## 4. UI, Design & Lint Guardrails

- Read `DESIGN.md` before UI edits:
  - Internal app / back-office: `ENERGY 1 / RHYTHM 2 / MOTION 1`.
  - Public landing (`resources/js/pages/landing/Index.tsx`): `ENERGY 2 / RHYTHM 3 / MOTION 2` (Bahasa Indonesia + interactive POS demo).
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

### Test Suites (`tests/Feature/` & `app/Modules/*/Tests/`)
- `tests/Feature/ModuleSystemTest.php` (Super Admin toggle RBAC, 404 gate on disabled modules, `kitchen_workflow` bypass, global cross-module boundary & asset resolution check)
- `app/Modules/Order/Tests/OrderTest.php` (offline cash/transfer, dynamic tax, manual QRIS, stock lock/restore, RBAC status transitions, faceted stats, domain events)
- `app/Modules/CashManagement/Tests/CashDrawerTest.php` (opening, movement reconciliation, variance notes, one open shift, access control)
- `app/Modules/Payment/Tests/MidtransWebhookTest.php` (generic + legacy routes, SHA512 signature verification, idempotency, stock restore, domain events)
- `app/Modules/Settings/Tests/AppSettingTest.php` & `EmailSettingsTest.php` (RBAC, encrypted secret storage, blank-input preservation, `.env` fallback)
- `app/Modules/AccessControl/Tests/AccessControlTest.php` (Super Admin permission filtering & deletion protection)
- `app/Modules/Catalog/Tests/ItemFilterStatsTest.php` (faceted item stats, `low_stock` vs `out_of_stock` separation, blank `is_active`)
- `app/Modules/Reporting/Tests/DashboardTest.php` & `ReportTest.php`
- `app/Modules/OnlineOrdering/Tests/` (catalog, table links, checkout, guest history, payment resumption, expiry, order emails, boundary check)

Run a single module's test suite:
```bash
php artisan test app/Modules/Order/Tests
```

### Further Documentation
- `ARCHITECTURE.md` — full folder structure, 7-module map, and modular monolith rules.
- `DESIGN.md` — design tokens, typography, accessibility, and motion rules.
- `README.md` — project overview and local setup.
- `docs/analytics_documentation.md` — dashboard analytics & shadcn/ui charts.
- `docs/dokumentasi.md` & `docs/implementasi.md` — RBAC design references.
