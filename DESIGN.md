# Point of Sale Design System

Dial (App / Back-office): ENERGY 1 / RHYTHM 2 / MOTION 1
Dial (Public Landing): ENERGY 2 / RHYTHM 3 / MOTION 1
Dial (Public Storefront / Menu): ENERGY 2 / RHYTHM 2 / MOTION 1
Dial (Public Auth): ENERGY 1 / RHYTHM 1 / MOTION 1

## 1. Visual Direction & Atmosphere

A restrained, high-precision monochrome interface built for fast daily cashier checkout, kitchen order tracking, and back-office reporting. Every surface stays calm and neutral so product photography, stock warnings, and payment totals stand out immediately during busy shifts.

**Stack**: Laravel 13, Inertia.js v3, React 19, TypeScript, Tailwind CSS v4, shadcn/ui (`new-york`, neutral CSS variables), and Lucide icons.

**Key Characteristics**:
- **Geist** (`--font-sans`, `--font-heading`) and **Geist Mono** (`--font-mono`) chosen for crisp legibility of dense prices, order codes, and operational tables.
- **Semantic token discipline**: All colors and surfaces map through shadcn CSS variables in `resources/css/app.css` so Light and Dark modes stay consistent.
- **Opt-in shadow-as-border**: Cards and elevated panels may use the `.surface-ring` utility backed by theme-aware CSS variables. Form controls keep standard shadcn borders so focus rings never collide.
- **Tabular figures**: Numerical columns, IDR totals, quantities, and receipts always align vertically via `tabular-nums`.

### Public Landing, Storefront & Auth Direction (`.public-square`)

- All pre-login public surfaces (`/`, `/menu`, `/order/{token}`, `/checkout`, `/my-orders`, `/my-orders/{id}`, and `/login`, `/forgot-password`, `/reset-password`, `/two-factor-challenge`, `/verify-email`, `/confirm-password`) are wrapped in `.public-square` (defined in `resources/css/app.css`) and written in natural Bahasa Indonesia.
- The visual language adopts `docs/design/square-source.design.md`:
  - **Typography split**: `Source Serif 4` (`--font-editorial`, weight 400, negative tracking) strictly for display headlines `>= 40px` (never body copy); `Inter` (`--font-public-sans`, weights 400-500) for sub-headings and body; `JetBrains Mono` (`--font-public-mono`, weight 500, uppercase tracking) for section eyebrows and tabular prices/order codes.
  - **Color discipline**: Pure black `#000000` ink and white `#ffffff` / warm cream `#f7f6f5` alternating surfaces (inverted cleanly in `.dark .public-square` to `#000000` / `#1f1f1f` / `#ffffff`). Brand blue (`#006aff` light on white, `#005ce0` on cream, `#4a95ff` dark) is outline/text/focus-ring only, never a filled CTA background. Primary CTAs use black-fill pills on light and white-fill pills on dark.
  - **Contrast-adjusted semantics**: Uses `#0b7a24` on light (`#4ade80` on dark) instead of `#0bb634` (2.71:1 fail) for success states, `#cc0023` (`#ff6b7d` on dark) for errors, `#595959` muted text (`#666666` eyebrow), and `#8a8a8a` (`#8e8e8e` dark) for interactive control borders (>= 3:1 non-text contrast).
  - **Geometry**: `9999px` full pills for buttons/nav/filters, `16px` for form inputs, `28px` / `36px` / `50px` responsive softened-square radius for feature and composite cards, and `4px` for compact brand marks.
- **Honest content adaptations (Antislop R-23/R-37/R-38)**: No fabricated merchant hero photography, no 8-up fake seller thumbnail grid, and no multi-column template footer with dead links. The hero uses a pure black editorial canvas with the real interactive POS simulator beneath it; the footer links only to real routes and store metadata.
- The authenticated back-office (`AppLayout`, `SettingsLayout`, and all admin pages) remains unchanged on `Geist`, `Geist Mono`, and neutral shadcn tokens.

### External Reference

- `docs/design/square-source.design.md` is the downloaded Square reference curated by shadcn.io from Square's public website. Scoped exclusively to `.public-square` public pages with the accessibility and honesty adaptations noted above.

## 2. shadcn/ui & Dark Mode Guardrails

- **Never edit `resources/js/components/ui/*` primitives** just to restyle one page. Customize global tokens in `resources/css/app.css` or compose classes at the call site.
- **Never hardcode raw monochrome hex values** (`#ffffff`, `#171717`, `#fafafa`) or light-only shadows (`rgba(0,0,0,0.08)`) in page components. Use `bg-background`, `text-foreground`, `bg-card`, `text-card-foreground`, `text-muted-foreground`, `border-border`, `border-input`, and `ring-ring`.
- **Keep `border-input` on form controls**: Do not override `box-shadow` on `Input`, `Select`, `Textarea`, `Button`, `Table`, or `Dialog`. Tailwind's `focus-visible:ring-*` uses `box-shadow`, so manual shadow overrides silently erase keyboard focus states.
- **Browser theming**: `:root` declares `color-scheme: light;` and `.dark` declares `color-scheme: dark;` so native scrollbars, date pickers, and inputs match the active theme.

## 3. Color Palette & POS Semantic Roles

### Core Neutrals (from `resources/css/app.css`)

| Token | Role |
|-------|------|
| `bg-background` / `text-foreground` | Main page canvas and primary readable text. |
| `bg-card` / `text-card-foreground` | Elevated cards, catalog tiles, and order panels. |
| `bg-primary` / `text-primary-foreground` | Primary CTAs, active filters, and emphasis totals. |
| `bg-secondary` / `bg-muted` | Subtle toolbars, inactive tabs, and table headers. |
| `text-muted-foreground` | Helper copy, timestamps, and secondary metadata (use `text-zinc-600 dark:text-zinc-300` when sitting on `bg-muted` to keep >= 4.5:1 AA contrast in Light Mode). |
| `border-border` / `border-input` | Hairline structural dividers and form control borders. |
| `bg-destructive` / `text-destructive-foreground` | Irreversible actions, failed states, and out-of-stock alerts. |
| `ring-ring` | Keyboard focus indicator (`:focus-visible`). |
| `var(--chart-1)`..`var(--chart-5)` | shadcn/ui Charts (`resources/js/components/ui/chart.tsx`, Recharts v3). Reference directly as `var(--chart-*)` because tokens are OKLCH; never wrap in `hsl(...)`. |

### POS Operational Statuses

Always pair status colors with explicit text labels (never rely on color alone):

| Status | Color Family | Meaning |
|--------|-------------|---------|
| `pending` | Amber | Awaiting payment confirmation or Midtrans webhook. |
| `settlement` | Emerald | Payment confirmed, ready for kitchen. |
| `cooked` | Indigo | Prepared by kitchen, ready to serve. |
| `served` | Blue | Delivered to the table. |
| `cancel` / `expire` | Red / Destructive | Cancelled or expired; stock restored. |
| `low_stock` | Amber | Stock is above 0 and at or below `min_stock`. |
| `out_of_stock` | Red / Destructive | Stock is 0; disabled from adding to cart. |

## 4. Typography & Copywriting

### Font Families & Features

- **Primary / Headings**: `Geist` (`--font-sans`, `--font-heading`) via Google Fonts in `resources/views/app.blade.php`.
- **Monospace**: `Geist Mono` (`--font-mono`) for order codes, recovery codes, and structured identifiers.
- **Display headings**: Tight tracking (`tracking-tight`) on headings; never add wide positive tracking to `Geist`.
- **Numbers**: Use `tabular-nums` (`font-variant-numeric: tabular-nums`) on prices, totals, stock counts, and KPI cards.
- **Wrapping**: Use `text-balance` on page headings and `text-pretty` on multi-line descriptions to prevent orphan words.

### Copywriting & Formatting

- **Language consistency**: Keep operational labels, tooltips, and dialogs in clear English (matching the refactored codebase) with Indonesian currency formatting (`Rp`) via `Intl.NumberFormat('id-ID')` in `@/lib/format-utils`. The public landing page (`resources/js/pages/landing/Index.tsx`) uses natural Bahasa Indonesia for local café, restaurant, and retail operators.
- **Active voice & specific CTAs**: Use verbs tied to the real action: "Complete Order", "Cancel Order", "Add Item", "Export to Excel" (avoid generic "Continue" or "Submit").
- **Constructive errors**: Tell the operator what failed and how to recover (e.g., "Payment amount must be at least equal to grand total.").
- **Ellipsis**: Use `…` in loading states and placeholders when signaling an example pattern (e.g., `Search order code…`).

## 5. Components & Interactions

### Forms & Inputs

- **Labels & hit targets**: Every `<input>`, `<select>`, and `<textarea>` must have an explicit `<label htmlFor="…">` (or `aria-label`). Interactive targets on touch/cashier screens should meet `>= 44px` height where practical.
- **Mobile inputs**: Keep input font size `>= 16px` (`text-base md:text-sm`) on mobile viewports to prevent iOS/iPad Safari auto-zoom. Never use `user-scalable=no` or `maximum-scale=1`.
- **Paste & typing**: Never block paste (`onPaste` + `preventDefault`). Allow user input and validate on submit or change.
- **Submission state**: Keep submit buttons enabled until submission starts. During flight, disable the button, show a spinner or saving text, and prevent duplicate submits.
- **Destructive actions**: Wrap deletes and order cancellations in the shared `DeleteConfirmDialog` (`@/components/delete-confirm-dialog`).

### Links & Buttons

- **Navigation**: Use Inertia `<Link>` or `<a>` for route navigation so browser behaviors (open in new tab, prefetch) work cleanly.
- **Actions**: Use `<button>` (or shadcn `<Button>`) exclusively for in-page actions and submissions. Never use clickable `<div>` elements for primary navigation or actions without keyboard semantics.

### Skeletons & Tooltips

- **Stable skeletons**: Match `<Skeleton>` dimensions to final card/table content to avoid layout shift.
- **Single TooltipProvider**: Rely on the root `<TooltipProvider>` in `resources/js/app.tsx`; do not wrap individual table rows in nested providers.

## 6. Depth, Elevation & Borders

- **Nested radii**: Keep child border radius smaller than its parent (`--radius-sm` / `--radius-md` inside `--radius-lg` cards).
- **Opt-in `.surface-ring`**: Defined in `resources/css/app.css` with theme-aware variables (`--surface-ring-shadow`) for Light and Dark modes. Use it on clean surface cards when you want a crisp ring plus subtle ambient lift without double borders.
- **Elevation restraint**: Reserve larger shadows for overlays, dialogs, sheets, and the sticky cart panel. Do not float every element equally.

## 7. Layout, State & Performance

- **Flex/Grid sizing**: Let CSS Flex and Grid handle sizing. Put `min-w-0` on flex children that contain truncated text.
- **URL as state**: Persist filters, search queries, and pagination in the URL using Inertia `router.get` and the shared `useFilter` hook (`@/hooks/use-filter`), so refresh and back/forward navigation stay in sync.
- **Scroll hygiene**: Use `overflow-x-hidden` on app content containers, `overscroll-behavior: contain` inside scrollable modals/sheets, and avoid unnecessary nested scrollbars.
- **Images**: Give product thumbnails explicit aspect ratios (`aspect-4/3` or fixed square dimensions) on `<img>` tags to prevent layout shift.

## 8. Animation & Motion

- **Honor reduced motion**: Respect `prefers-reduced-motion` when adding transitions or Framer Motion animations.
- **Compositor-friendly properties**: Animate `transform` and `opacity` only; avoid animating `width`, `height`, or `top`.
- **No `transition-all`**: List explicit properties such as `transition-colors`, `transition-shadow`, or `transition-transform`.
- **Interruptible**: Keep transitions short and responsive for rapid cashier clicks.

## 9. Accessibility (A11y)

- **Keyboard focus**: Never strip focus outlines without a visible `focus-visible:ring-*` replacement. Verify `Tab`, `Enter`, `Space`, and `Escape` work on all dialogs and sheets.
- **ARIA labels**: Icon-only buttons require `aria-label` or `sr-only` text. Product images require meaningful `alt` text; decorative icons stay `aria-hidden="true"`.
- **Contrast**: Maintain WCAG AA contrast (at least 4.5:1 for normal text, 3:1 for large text) in both Light and Dark modes.
- **Locale formatting**: Format currency and dates using `@/lib/format-utils` and `@/lib/date-utils` rather than manual string concatenation.

## 10. Quick Checklist for AI Coding Agents

- Use `resources/css/app.css` tokens only (no hardcoded `#fff`/`#171717` in components).
- Keep `resources/js/components/ui/*` untouched; apply `.surface-ring` only on cards/panels where desired.
- Use `Geist` (`font-sans` / `font-heading`), `Geist Mono` (`font-mono`), and `tabular-nums` for all numeric values.
- Use Inertia `<Link>` for navigation, `<Button>` for actions, `useFilter` for URL-backed filters, and `DeleteConfirmDialog` for destructive confirmations.
- Verify both Light and Dark modes, mobile breakpoints (`>= 16px` inputs, no horizontal overflow), and `bun run lint:check` + `bun run types:check`.
