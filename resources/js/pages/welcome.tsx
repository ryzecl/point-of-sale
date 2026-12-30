import { Head, Link, usePage } from '@inertiajs/react';
import {
    BarChart3,
    ClipboardList,
    Menu,
    Moon,
    Package,
    Sun,
    X,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import AppLogoIcon from '@/components/app-logo-icon';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { useAppearance } from '@/hooks/use-appearance';
import { getOrderStatusBadgeClass } from '@/lib/status-styles';
import { dashboard, home, login, register } from '@/routes';

const navLinks = [
    { label: 'Modules', href: '#modules' },
    { label: 'Order Flow', href: '#workflow' },
    { label: 'Roles', href: '#roles' },
];

const secondaryModules = [
    {
        icon: ClipboardList,
        title: 'Order & Kitchen Queue',
        description:
            'Track every order from pending payment through settlement, kitchen preparation, and table service. Pending orders can be cancelled with automatic stock restoration.',
    },
    {
        icon: Package,
        title: 'Menu & Inventory Alerts',
        description:
            'Organize products by category, manage active visibility and product photos, and surface low-stock or out-of-stock warnings before items run dry.',
    },
    {
        icon: BarChart3,
        title: 'Sales Analytics & Excel Export',
        description:
            'Review daily, weekly, monthly, and yearly paid revenue trends, payment method splits, top-selling items, and export filtered sales reports to Excel.',
    },
];

const orderLifecycle = [
    {
        status: 'pending',
        label: 'Pending',
        description: 'Transfer/QRIS orders await payment or Midtrans webhook.',
    },
    {
        status: 'settlement',
        label: 'Settlement',
        description: 'Cash orders settle immediately; paid orders enter kitchen.',
    },
    {
        status: 'cooked',
        label: 'Cooked',
        description: 'Kitchen marks the order ready for table handoff.',
    },
    {
        status: 'served',
        label: 'Served',
        description: 'Order is delivered and completed in reporting.',
    },
];

const roleDefinitions = [
    {
        name: 'Super Admin',
        summary:
            'Full access across dashboard, cashier, orders, menu, categories, users, roles, and sales reports.',
    },
    {
        name: 'Admin',
        summary:
            'Manages operations, users, roles (excluding Super Admin), menu catalog, orders, and reports.',
    },
    {
        name: 'Cashier',
        summary:
            'Accesses the cashier catalog, creates cash or Midtrans orders, confirms payments, and serves cooked orders.',
    },
    {
        name: 'Chef',
        summary:
            'Views incoming settled orders on the queue and marks them cooked when ready for service.',
    },
];

type WelcomePageProps = {
    auth: {
        user?: unknown;
    };
    name?: string;
};

export default function Welcome({
    canRegister = true,
}: {
    canRegister?: boolean;
}) {
    const { auth, name } = usePage<WelcomePageProps>().props;
    const appName = name || 'Point of Sale';
    const isAuthenticated = Boolean(auth.user);
    const { resolvedAppearance, updateAppearance } = useAppearance();
    const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

    useEffect(() => {
        if (!mobileMenuOpen) {
            return;
        }

        const onKeyDown = (event: KeyboardEvent) => {
            if (event.key === 'Escape') {
                setMobileMenuOpen(false);
            }
        };

        window.addEventListener('keydown', onKeyDown);

        return () => window.removeEventListener('keydown', onKeyDown);
    }, [mobileMenuOpen]);

    const toggleTheme = () => {
        updateAppearance(resolvedAppearance === 'dark' ? 'light' : 'dark');
    };

    return (
        <div className="min-h-screen bg-background text-foreground">
            <Head title={appName} />

            <header className="sticky top-0 z-50 border-b border-border bg-background/95">
                <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4 sm:px-6">
                    <Link
                        href={home()}
                        className="flex min-h-11 items-center gap-2.5 rounded-md px-1 font-heading text-base font-semibold tracking-tight text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
                    >
                        <span className="flex size-8 items-center justify-center rounded-md bg-primary text-primary-foreground">
                            <AppLogoIcon className="size-4 fill-current" />
                        </span>
                        <span translate="no">{appName}</span>
                    </Link>

                    <nav
                        aria-label="Primary"
                        className="hidden items-center gap-1 md:flex"
                    >
                        {navLinks.map((link) => (
                            <a
                                key={link.href}
                                href={link.href}
                                className="inline-flex min-h-11 items-center rounded-md px-3 text-sm font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
                            >
                                {link.label}
                            </a>
                        ))}
                    </nav>

                    <div className="flex items-center gap-2">
                        <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            className="h-11 w-11"
                            onClick={toggleTheme}
                            aria-label="Toggle color theme"
                        >
                            {resolvedAppearance === 'dark' ? (
                                <Sun className="size-4" aria-hidden="true" />
                            ) : (
                                <Moon className="size-4" aria-hidden="true" />
                            )}
                        </Button>

                        <div className="hidden items-center gap-2 md:flex">
                            {isAuthenticated ? (
                                <Button asChild className="h-10">
                                    <Link href={dashboard()}>
                                        Open Dashboard
                                    </Link>
                                </Button>
                            ) : (
                                <>
                                    <Button
                                        asChild
                                        variant="ghost"
                                        className="h-10"
                                    >
                                        <Link href={login()}>Sign In</Link>
                                    </Button>
                                    {canRegister && (
                                        <Button asChild className="h-10">
                                            <Link href={register()}>
                                                Create Account
                                            </Link>
                                        </Button>
                                    )}
                                </>
                            )}
                        </div>

                        <Button
                            type="button"
                            variant="outline"
                            className="h-11 gap-2 px-3 md:hidden"
                            onClick={() => setMobileMenuOpen((prev) => !prev)}
                            aria-expanded={mobileMenuOpen}
                            aria-controls="mobile-nav"
                        >
                            {mobileMenuOpen ? (
                                <X className="size-4" aria-hidden="true" />
                            ) : (
                                <Menu className="size-4" aria-hidden="true" />
                            )}
                            <span>Menu</span>
                        </Button>
                    </div>
                </div>

                {mobileMenuOpen && (
                    <nav
                        id="mobile-nav"
                        aria-label="Mobile"
                        className="border-t border-border bg-background px-4 py-3 md:hidden"
                    >
                        <div className="flex flex-col gap-1">
                            {navLinks.map((link) => (
                                <a
                                    key={link.href}
                                    href={link.href}
                                    onClick={() => setMobileMenuOpen(false)}
                                    className="flex min-h-11 items-center rounded-md px-3 text-sm font-medium text-foreground transition-colors hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
                                >
                                    {link.label}
                                </a>
                            ))}
                        </div>
                        <div className="mt-3 flex flex-col gap-2 border-t border-border pt-3">
                            {isAuthenticated ? (
                                <Button asChild className="h-11 w-full">
                                    <Link href={dashboard()}>
                                        Open Dashboard
                                    </Link>
                                </Button>
                            ) : (
                                <>
                                    <Button
                                        asChild
                                        variant="outline"
                                        className="h-11 w-full"
                                    >
                                        <Link href={login()}>Sign In</Link>
                                    </Button>
                                    {canRegister && (
                                        <Button asChild className="h-11 w-full">
                                            <Link href={register()}>
                                                Create Account
                                            </Link>
                                        </Button>
                                    )}
                                </>
                            )}
                        </div>
                    </nav>
                )}
            </header>

            <main>
                <section className="mx-auto max-w-6xl px-4 py-12 sm:px-6 md:py-20">
                    <div className="grid items-center gap-10 lg:grid-cols-12 lg:gap-12">
                        <div className="lg:col-span-6">
                            <h1 className="text-balance font-heading text-3xl leading-tight font-bold tracking-tight text-foreground sm:text-5xl">
                                Point of sale for fast counter checkout and
                                kitchen handoff.
                            </h1>
                            <p className="mt-4 max-w-xl text-base leading-7 text-pretty text-muted-foreground sm:text-lg">
                                Manage cash and Midtrans QRIS/transfer orders,
                                stock levels, role-based permissions, thermal
                                receipts, and Excel sales reports from one
                                operational workspace.
                            </p>

                            <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:items-center">
                                {isAuthenticated ? (
                                    <Button asChild className="h-11 px-5">
                                        <Link href={dashboard()}>
                                            Open Dashboard
                                        </Link>
                                    </Button>
                                ) : (
                                    <Button asChild className="h-11 px-5">
                                        <Link href={login()}>
                                            Sign In to POS
                                        </Link>
                                    </Button>
                                )}
                                <Button
                                    asChild
                                    variant="outline"
                                    className="h-11 px-5"
                                >
                                    <a href="#modules">Explore Modules</a>
                                </Button>
                            </div>
                        </div>

                        <div className="lg:col-span-6">
                            <div className="surface-ring overflow-hidden rounded-xl border border-border bg-card p-2">
                                <img
                                    src="/images/landing/hero-mockup.png"
                                    alt="Point of Sale dashboard preview"
                                    className="aspect-[1.18/1] w-full rounded-lg object-cover object-left-top"
                                />
                            </div>
                        </div>
                    </div>
                </section>

                <section
                    id="modules"
                    className="border-t border-border bg-muted/30 py-14 md:py-20"
                >
                    <div className="mx-auto max-w-6xl px-4 sm:px-6">
                        <div className="max-w-2xl">
                            <h2 className="text-balance font-heading text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
                                Built around daily store operations
                            </h2>
                            <p className="mt-2 text-sm leading-6 text-muted-foreground sm:text-base">
                                Every module maps directly to counter checkout,
                                order fulfillment, inventory, and reporting.
                            </p>
                        </div>

                        <div className="surface-ring mt-8 grid overflow-hidden rounded-xl border border-border bg-card lg:grid-cols-12">
                            <div className="flex flex-col justify-center p-6 sm:p-8 lg:col-span-5">
                                <h3 className="font-heading text-xl font-semibold tracking-tight text-foreground">
                                    Cashier POS &amp; Midtrans Checkout
                                </h3>
                                <p className="mt-3 text-sm leading-6 text-muted-foreground">
                                    Filter the active catalog by category,
                                    price, or availability. Cart quantities stop
                                    at available stock, tax calculates at 10%
                                    VAT, cash orders compute change, transfer
                                    orders open Midtrans Snap, and completed
                                    orders print as thermal receipts.
                                </p>
                            </div>
                            <div className="border-t border-border bg-muted/40 p-3 lg:col-span-7 lg:border-t-0 lg:border-l">
                                <img
                                    src="/images/landing/feature-analytics.png"
                                    alt="Sales analytics and checkout view"
                                    className="aspect-[1.2/1] w-full rounded-lg object-cover"
                                />
                            </div>
                        </div>

                        <div className="mt-6 divide-y divide-border overflow-hidden rounded-xl border border-border bg-card">
                            {secondaryModules.map((mod) => {
                                const Icon = mod.icon;

                                return (
                                    <div
                                        key={mod.title}
                                        className="flex flex-col gap-3 p-5 sm:flex-row sm:items-start sm:gap-4 sm:p-6"
                                    >
                                        <div className="flex size-10 shrink-0 items-center justify-center rounded-md border border-border bg-muted text-foreground">
                                            <Icon
                                                className="size-5"
                                                aria-hidden="true"
                                            />
                                        </div>
                                        <div className="min-w-0">
                                            <h3 className="font-heading text-base font-semibold text-foreground">
                                                {mod.title}
                                            </h3>
                                            <p className="mt-1 text-sm leading-6 text-muted-foreground">
                                                {mod.description}
                                            </p>
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                    </div>
                </section>

                <section
                    id="workflow"
                    className="border-t border-border py-14 md:py-20"
                >
                    <div className="mx-auto max-w-6xl px-4 sm:px-6">
                        <div className="max-w-2xl">
                            <h2 className="text-balance font-heading text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
                                Clear order lifecycle from payment to table
                            </h2>
                            <p className="mt-2 text-sm leading-6 text-muted-foreground sm:text-base">
                                Stock is reserved on order creation and restored
                                automatically if a pending order is cancelled or
                                expires.
                            </p>
                        </div>

                        <ol className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                            {orderLifecycle.map((step, index) => (
                                <li
                                    key={step.status}
                                    className="rounded-xl border border-border bg-card p-5"
                                >
                                    <div className="flex items-center justify-between gap-2">
                                        <span className="font-mono text-xs text-muted-foreground tabular-nums">
                                            0{index + 1}
                                        </span>
                                        <Badge
                                            className={`font-mono text-xs uppercase ${getOrderStatusBadgeClass(step.status)}`}
                                        >
                                            {step.label}
                                        </Badge>
                                    </div>
                                    <p className="mt-3 text-sm leading-6 text-muted-foreground">
                                        {step.description}
                                    </p>
                                </li>
                            ))}
                        </ol>
                    </div>
                </section>

                <section
                    id="roles"
                    className="border-t border-border bg-muted/30 py-14 md:py-20"
                >
                    <div className="mx-auto max-w-6xl px-4 sm:px-6">
                        <div className="max-w-2xl">
                            <h2 className="text-balance font-heading text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
                                Role-based access for your team
                            </h2>
                            <p className="mt-2 text-sm leading-6 text-muted-foreground sm:text-base">
                                Powered by Spatie Laravel Permission with
                                route-level checks and sidebar filtering.
                            </p>
                        </div>

                        <div className="mt-8 grid gap-4 sm:grid-cols-2">
                            {roleDefinitions.map((role) => (
                                <div
                                    key={role.name}
                                    className="rounded-xl border border-border bg-card p-5"
                                >
                                    <h3 className="font-heading text-base font-semibold text-foreground">
                                        {role.name}
                                    </h3>
                                    <p className="mt-2 text-sm leading-6 text-muted-foreground">
                                        {role.summary}
                                    </p>
                                </div>
                            ))}
                        </div>
                    </div>
                </section>

                <section className="border-t border-border py-14 md:py-20">
                    <div className="mx-auto flex max-w-6xl flex-col items-start justify-between gap-6 px-4 sm:px-6 md:flex-row md:items-center">
                        <div>
                            <h2 className="font-heading text-2xl font-bold tracking-tight text-foreground">
                                Ready to open the register?
                            </h2>
                            <p className="mt-1 text-sm text-muted-foreground">
                                Sign in to start processing orders or inspect
                                today&apos;s sales report.
                            </p>
                        </div>
                        <div className="flex flex-wrap gap-3">
                            {isAuthenticated ? (
                                <Button asChild className="h-11 px-5">
                                    <Link href={dashboard()}>
                                        Open Cashier Dashboard
                                    </Link>
                                </Button>
                            ) : (
                                <>
                                    <Button asChild className="h-11 px-5">
                                        <Link href={login()}>
                                            Sign In to POS
                                        </Link>
                                    </Button>
                                    {canRegister && (
                                        <Button
                                            asChild
                                            variant="outline"
                                            className="h-11 px-5"
                                        >
                                            <Link href={register()}>
                                                Create Account
                                            </Link>
                                        </Button>
                                    )}
                                </>
                            )}
                        </div>
                    </div>
                </section>
            </main>

            <footer className="border-t border-border bg-background py-8">
                <div className="mx-auto flex max-w-6xl flex-col gap-4 px-4 text-sm text-muted-foreground sm:px-6 md:flex-row md:items-center md:justify-between">
                    <div className="flex items-center gap-2 font-medium text-foreground">
                        <span className="flex size-7 items-center justify-center rounded-md bg-primary text-primary-foreground">
                            <AppLogoIcon className="size-3.5 fill-current" />
                        </span>
                        <span translate="no">{appName}</span>
                    </div>
                    <div className="flex flex-wrap items-center gap-5">
                        <a
                            href="#modules"
                            className="transition-colors hover:text-foreground"
                        >
                            Modules
                        </a>
                        <a
                            href="#workflow"
                            className="transition-colors hover:text-foreground"
                        >
                            Order Flow
                        </a>
                        <a
                            href="#roles"
                            className="transition-colors hover:text-foreground"
                        >
                            Roles
                        </a>
                        <Link
                            href={login()}
                            className="transition-colors hover:text-foreground"
                        >
                            Sign In
                        </Link>
                    </div>
                </div>
            </footer>
        </div>
    );
}
