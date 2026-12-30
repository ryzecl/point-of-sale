import { Link, usePage } from '@inertiajs/react';
import { Moon, ShoppingBag, Sun } from 'lucide-react';
import AppLogoIcon from '@/components/app-logo-icon';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { useAppearance } from '@/hooks/use-appearance';
import { dashboard, login } from '@/routes';

interface StorefrontHeaderProps {
    storeName: string;
    subtitle: string;
    cartCount: number;
    onCartClick?: () => void;
}

export function StorefrontHeader({
    storeName,
    subtitle,
    cartCount,
    onCartClick,
}: StorefrontHeaderProps) {
    const { auth } = usePage<{ auth?: { user?: unknown } }>().props;
    const isAuthenticated = Boolean(auth?.user);
    const { resolvedAppearance, updateAppearance } = useAppearance();

    return (
        <header className="sticky top-0 z-40 border-b border-border bg-background/95">
            <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-3 px-4 sm:px-6">
                <div className="flex min-w-0 items-center gap-2.5">
                    <span className="flex size-8 shrink-0 items-center justify-center rounded-md bg-primary text-primary-foreground">
                        <AppLogoIcon className="size-4 fill-current" />
                    </span>
                    <div className="min-w-0">
                        <p
                            translate="no"
                            className="truncate font-heading text-sm font-bold tracking-tight text-foreground sm:text-base"
                        >
                            {storeName}
                        </p>
                        <p className="truncate font-mono text-[11px] text-muted-foreground">
                            {subtitle}
                        </p>
                    </div>
                </div>

                <div className="flex items-center gap-2">
                    <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        className="h-11 w-11"
                        onClick={() =>
                            updateAppearance(
                                resolvedAppearance === 'dark'
                                    ? 'light'
                                    : 'dark',
                            )
                        }
                        aria-label="Toggle color theme"
                    >
                        {resolvedAppearance === 'dark' ? (
                            <Sun className="size-4" aria-hidden="true" />
                        ) : (
                            <Moon className="size-4" aria-hidden="true" />
                        )}
                    </Button>

                    {onCartClick && (
                        <Button
                            type="button"
                            variant="outline"
                            onClick={onCartClick}
                            className="min-h-11 gap-2 px-3 lg:hidden"
                        >
                            <ShoppingBag
                                className="size-4"
                                aria-hidden="true"
                            />
                            <span className="font-mono text-xs tabular-nums">
                                {cartCount}
                            </span>
                        </Button>
                    )}

                    {!onCartClick && (
                        <Badge
                            variant="outline"
                            className="font-mono text-xs tabular-nums"
                        >
                            {cartCount} items
                        </Badge>
                    )}

                    <Button
                        asChild
                        variant="ghost"
                        className="hidden min-h-11 px-3 text-xs font-medium sm:inline-flex"
                    >
                        <Link href={isAuthenticated ? dashboard() : login()}>
                            {isAuthenticated ? 'Dashboard' : 'Staff Login'}
                        </Link>
                    </Button>
                </div>
            </div>
        </header>
    );
}
