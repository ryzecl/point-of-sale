# Point of Sale (POS)

Modern web-based Point of Sale application built with **Laravel 13**, **Inertia.js v3**, **React 19 (TypeScript)**, **Tailwind CSS v4**, and **shadcn/ui** (`new-york`), using a **Full Modular Monolith** architecture with strict module boundaries and runtime feature toggles.

## Key Features

- **Cashier POS**: Fast catalog search & inline faceted filters, stock limit guards, dynamic sales tax (`PPN` / `PB1`), cash change calculator, thermal receipt printing, and multi-provider non-cash checkout (`Midtrans Snap`, `Manual QRIS`).
- **Order & Kitchen Workflow**: Full order lifecycle (`Pending -> Settlement -> Cooked -> Served`) with `Cancel / Expire` automatic stock restoration, atomic row locking (`lockForUpdate`), and optional `kitchen_workflow` toggle for retail stores.
- **Menu & Inventory Management**: Categories, product images, active/inactive toggle, aligned `Low Stock` (`stock > 0 && stock <= min_stock`) and `Out of Stock` (`stock <= 0`) alerts, and faceted status cards.
- **Dashboard & Reports**: shadcn/ui Charts (Recharts v3) with interactive `Revenue` / `Orders` area chart, donut payment breakdown, top-selling items, clickable recent orders, period filters, and Excel (`.xlsx`) sales export.
- **App Settings (RBAC)**: Configure store/receipt identity, tax & order prefix rules, encrypted payment gateway keys with `.env` fallback, live connection testing, and runtime feature module checklists.
- **Role-Based Access Control**: Granular permissions powered by `spatie/laravel-permission` (`super_admin`, `admin`, `cashier`, `chef`).
- **Public Landing Page**: Bahasa Indonesia monochrome high-contrast landing page with an interactive client-side POS & thermal receipt simulation.

## Architecture & Modules (`app/Modules/`)

Business domains live as isolated modules under `app/Modules/`, communicating only through the Shared Kernel (`app/Contracts/`, `app/DTOs/`, `app/Enums/`, `app/Events/`). See [`ARCHITECTURE.md`](./ARCHITECTURE.md) for the full folder layout and boundary rules.

- **Modules**: `Settings`, `AccessControl`, `Catalog`, `Payment`, `Order`, `Reporting`, and `OnlineOrdering`.

### Toggleable Feature Flags

Managed by **Super Admin** in **System -> App Settings -> Feature Modules**:

| Module Key | Default | Description |
|---|---|---|
| `core_pos` | ON (locked) | Core dashboard, cashier, orders, catalog, users, and RBAC. |
| `kitchen_workflow` | ON | Enables the Chef `Cooked` stage (`Settlement -> Cooked -> Served`). Off allows direct `Settlement -> Served`. |
| `sales_reports` | ON | Enables `/reports/sales` and Excel export downloads. |
| `online_ordering` | OFF | [Online ordering](./app/Modules/OnlineOrdering/README.md) with a public catalog, QR table menus, checkout, session and verified-email order history, and order tracking. |

## Tech Stack

- **Backend**: Laravel 13, PHP 8.3+, Spatie Permission v7, Maatwebsite Excel, Midtrans PHP SDK
- **Frontend**: Inertia.js v3, React 19, TypeScript, Tailwind CSS v4, shadcn/ui, Recharts v3, Lucide Icons
- **Package Manager / Runtime**: **Bun** (`bun`)

## Local Setup

```bash
composer install
cp .env.example .env
php artisan key:generate
php artisan migrate
php artisan db:seed --class=RolePermissionSeeder
php artisan storage:link
bun install
```

Run dev servers together (uses Bun):

```bash
composer run dev
```

Or run frontend checks individually:

```bash
bun run types:check
bun run lint:check
bun run build
```

Run backend tests:

```bash
php artisan test
```

## Payment Webhooks

- Generic provider endpoint: `POST /api/webhooks/payment/{provider}` (e.g. `/api/webhooks/payment/midtrans`)
- Legacy Midtrans alias (kept active): `POST /api/webhook/midtrans`

Midtrans credentials can be managed in **App Settings -> Payment Gateway** (encrypted in DB) with automatic fallback to `config/midtrans.php` / `.env`.

## Adding a New Module

```bash
php artisan make:module Discounts --key=discounts --description="Promo and voucher rules"
```

Register the generated provider class inside `config/modules.php`.

## Documentation

- [`ARCHITECTURE.md`](./ARCHITECTURE.md) — Full folder structure, 7-module map, and modular monolith rules.
- [`AGENTS.md`](./AGENTS.md) — Architecture, invariants, and conventions for developers & AI agents.
- [`DESIGN.md`](./DESIGN.md) — Design system tokens, typography, contrast, and motion rules.
- [`app/Modules/OnlineOrdering/README.md`](./app/Modules/OnlineOrdering/README.md) — Online ordering module guide.
- [`docs/analytics_documentation.md`](./docs/analytics_documentation.md) — Dashboard analytics and shadcn/ui Charts.
- [`docs/dokumentasi.md`](./docs/dokumentasi.md) — RBAC technical documentation.
- [`docs/implementasi.md`](./docs/implementasi.md) — RBAC implementation reference.
