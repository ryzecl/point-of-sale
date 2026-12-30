import { Link } from '@inertiajs/react';
import { Moon, ShoppingBag, Sun } from 'lucide-react';
import AppLogoIcon from '@/components/app-logo-icon';
import { Button } from '@/components/ui/button';
import { useAppearance } from '@/hooks/use-appearance';

interface StorefrontHeaderProps {
    storeName: string;
    subtitle?: string;
    menuUrl: string;
    cartCount?: number;
    checkoutUrl?: string;
}

export function StorefrontHeader({
    storeName,
    subtitle,
    menuUrl,
    cartCount = 0,
    checkoutUrl,
}: StorefrontHeaderProps) {
    const { resolvedAppearance, updateAppearance } = useAppearance();

    return (
        <header className="sticky top-0 z-40 border-b border-border bg-background">
            <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-x-4 px-4 sm:px-6">
                <Link
                    href={menuUrl}
                    className="flex min-h-14 min-w-0 flex-1 items-center gap-2.5 rounded-md focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
                >
                    <span className="flex size-8 shrink-0 items-center justify-center rounded-md bg-primary text-primary-foreground">
                        <AppLogoIcon
                            className="size-4 fill-current"
                            aria-hidden="true"
                        />
                    </span>
                    <div className="min-w-0">
                        <p
                            translate="no"
                            className="truncate font-heading text-sm font-bold tracking-tight sm:text-base"
                        >
                            {storeName}
                        </p>
                        {subtitle && (
                            <p className="truncate text-xs text-muted-foreground">
                                {subtitle}
                            </p>
                        )}
                    </div>
                </Link>

                <nav
                    aria-label="Storefront navigation"
                    className="order-last flex w-full flex-wrap items-center gap-1 pb-2 sm:order-0 sm:w-auto sm:pb-0"
                >
                    <Button
                        asChild
                        variant="ghost"
                        className="min-h-11 px-2 sm:px-3"
                    >
                        <Link href={menuUrl}>Menu</Link>
                    </Button>
                    <Button
                        asChild
                        variant="ghost"
                        className="min-h-11 px-2 sm:px-3"
                    >
                        <Link href="/my-orders">My Orders</Link>
                    </Button>
                    {checkoutUrl && (
                        <Button
                            asChild
                            variant="outline"
                            className="ml-auto min-h-11 gap-1.5 px-2 sm:px-3"
                        >
                            <Link
                                href={checkoutUrl}
                                aria-label={`Checkout, ${cartCount} ${cartCount === 1 ? 'item' : 'items'}`}
                            >
                                <ShoppingBag
                                    className="size-4"
                                    aria-hidden="true"
                                />
                                Checkout
                                <span className="font-mono text-xs tabular-nums">
                                    {cartCount}
                                </span>
                            </Link>
                        </Button>
                    )}
                </nav>

                <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    className="size-11 shrink-0"
                    onClick={() =>
                        updateAppearance(
                            resolvedAppearance === 'dark' ? 'light' : 'dark',
                        )
                    }
                    aria-label={
                        resolvedAppearance === 'dark'
                            ? 'Use light theme'
                            : 'Use dark theme'
                    }
                >
                    {resolvedAppearance === 'dark' ? (
                        <Sun className="size-4" aria-hidden="true" />
                    ) : (
                        <Moon className="size-4" aria-hidden="true" />
                    )}
                </Button>
            </div>
        </header>
    );
}
