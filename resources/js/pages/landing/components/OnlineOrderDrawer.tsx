import { Link } from '@inertiajs/react';
import {
    ChevronRight,
    Minus,
    Plus,
    ReceiptText,
    ShoppingBag,
    Trash2,
} from 'lucide-react';
import { useState, useSyncExternalStore } from 'react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
    Sheet,
    SheetContent,
    SheetDescription,
    SheetHeader,
    SheetTitle,
    SheetTrigger,
} from '@/components/ui/sheet';
import { formatDateTime } from '@/lib/date-utils';
import { formatCurrency } from '@/lib/format-utils';
import { getOrderStatusBadgeClass } from '@/lib/status-styles';

export interface LandingOnlineOrderSummary {
    id: string;
    orderCode: string;
    status: string;
    createdAt: string;
    grandTotal: number;
    tableNumber: number;
    paymentMethod: string;
}

export interface LandingOnlineOrderingProps {
    menuUrl: string;
    ordersUrl: string;
    checkoutAllowed: boolean;
    ordersCount: number;
    activeOrdersCount: number;
    recentOrders: LandingOnlineOrderSummary[];
}

interface StoredCartItem {
    id: number;
    name: string;
    price: number;
    stock: number;
    quantity: number;
}

const CART_STORAGE_KEY = 'pos.online-ordering.storefront.cart';
const MAX_PUBLIC_ITEM_QUANTITY = 99;
const MAX_DISTINCT_ITEMS = 100;

const emptyCart: StoredCartItem[] = [];
let cachedCart: StoredCartItem[] | null = null;
const cartListeners = new Set<() => void>();

const ORDER_STATUS_LABELS: Record<string, string> = {
    pending: 'Menunggu Bayar',
    settlement: 'Dibayar',
    cooked: 'Siap',
    served: 'Selesai',
    cancel: 'Dibatalkan',
    expire: 'Kedaluwarsa',
};

function subscribeCart(onChange: () => void) {
    cartListeners.add(onChange);

    const handleStorage = (event: StorageEvent) => {
        if (event.key === CART_STORAGE_KEY) {
            cachedCart = null;
            onChange();
        }
    };

    window.addEventListener('storage', handleStorage);

    return () => {
        cartListeners.delete(onChange);
        window.removeEventListener('storage', handleStorage);
    };
}

function readCart(): StoredCartItem[] {
    if (cachedCart !== null) {
        return cachedCart;
    }

    try {
        const raw: unknown = JSON.parse(
            sessionStorage.getItem(CART_STORAGE_KEY) ?? '[]',
        );

        if (Array.isArray(raw)) {
            const validItems = raw
                .filter((item): item is StoredCartItem => {
                    return (
                        item !== null &&
                        typeof item === 'object' &&
                        Number.isSafeInteger(item.id) &&
                        item.id > 0 &&
                        typeof item.name === 'string' &&
                        (typeof item.price === 'number' ||
                            typeof item.price === 'string') &&
                        Number.isFinite(Number(item.price)) &&
                        Number.isInteger(item.quantity) &&
                        item.quantity > 0 &&
                        item.quantity <= MAX_PUBLIC_ITEM_QUANTITY
                    );
                })
                .map((item) => ({
                    ...item,
                    price: Number(item.price),
                    stock: Number.isFinite(Number(item.stock))
                        ? Number(item.stock)
                        : MAX_PUBLIC_ITEM_QUANTITY,
                }));

            const uniqueItems = Array.from(
                new Map(validItems.map((item) => [item.id, item])).values(),
            ).slice(0, MAX_DISTINCT_ITEMS);

            cachedCart = uniqueItems;

            return uniqueItems;
        }
    } catch {
        // Storage may be unavailable in restricted browsing modes.
    }

    cachedCart = emptyCart;

    return emptyCart;
}

function writeCart(nextCart: StoredCartItem[]) {
    cachedCart = nextCart;

    try {
        if (nextCart.length === 0) {
            sessionStorage.removeItem(CART_STORAGE_KEY);
        } else {
            sessionStorage.setItem(CART_STORAGE_KEY, JSON.stringify(nextCart));
        }
    } catch {
        // Ignore storage write errors so the drawer stays usable in memory.
    }

    cartListeners.forEach((notify) => notify());
}

function getServerCartSnapshot(): StoredCartItem[] {
    return emptyCart;
}

function useLandingStorefrontCart() {
    const cart = useSyncExternalStore(
        subscribeCart,
        readCart,
        getServerCartSnapshot,
    );

    const incrementItem = (id: number) => {
        const items = readCart();
        const next = items.map((item) => {
            if (item.id !== id) {
                return item;
            }

            const limit = Math.min(item.stock, MAX_PUBLIC_ITEM_QUANTITY);

            if (item.quantity >= limit) {
                return item;
            }

            return { ...item, quantity: item.quantity + 1 };
        });

        writeCart(next);
    };

    const decrementItem = (id: number) => {
        const next = readCart()
            .map((item) =>
                item.id === id
                    ? { ...item, quantity: item.quantity - 1 }
                    : item,
            )
            .filter((item) => item.quantity > 0);

        writeCart(next);
    };

    const removeItem = (id: number) => {
        writeCart(readCart().filter((item) => item.id !== id));
    };

    const cartCount = cart.reduce((total, item) => total + item.quantity, 0);
    const subtotal = cart.reduce(
        (total, item) => total + item.price * item.quantity,
        0,
    );

    const params = new URLSearchParams();
    cart.forEach(({ id }) => params.append('items[]', String(id)));
    const query = params.toString();

    return {
        cart,
        cartCount,
        subtotal,
        checkoutUrl: query ? `/checkout?${query}` : '/checkout',
        incrementItem,
        decrementItem,
        removeItem,
    };
}

interface OnlineOrderDrawerProps {
    onlineOrdering: LandingOnlineOrderingProps;
    taxRateDecimal: number;
    taxLabel: string;
}

export default function OnlineOrderDrawer({
    onlineOrdering,
    taxRateDecimal,
    taxLabel,
}: OnlineOrderDrawerProps) {
    const {
        cart,
        cartCount,
        subtotal,
        checkoutUrl,
        incrementItem,
        decrementItem,
        removeItem,
    } = useLandingStorefrontCart();
    const [open, setOpen] = useState(false);
    const [selectedTab, setSelectedTab] = useState<'cart' | 'orders' | null>(
        null,
    );

    const defaultTab: 'cart' | 'orders' =
        cartCount === 0 && onlineOrdering.recentOrders.length > 0
            ? 'orders'
            : 'cart';
    const activeTab = selectedTab ?? defaultTab;

    const badgeCount =
        cartCount > 0
            ? cartCount
            : onlineOrdering.activeOrdersCount > 0
              ? onlineOrdering.activeOrdersCount
              : onlineOrdering.ordersCount;

    const taxAmount = subtotal * taxRateDecimal;
    const grandTotal = subtotal + taxAmount;

    return (
        <Sheet open={open} onOpenChange={setOpen}>
            <SheetTrigger asChild>
                <Button
                    type="button"
                    variant="outline"
                    className="h-11 gap-2 px-3"
                    aria-label={`Keranjang dan riwayat pesanan${badgeCount > 0 ? `, ${badgeCount}` : ''}`}
                >
                    <ShoppingBag className="size-4" aria-hidden="true" />
                    <span className="hidden sm:inline">Keranjang</span>
                    {badgeCount > 0 && (
                        <span className="inline-flex min-w-5 items-center justify-center rounded-full bg-primary px-1.5 py-0.5 font-mono text-xs leading-none font-semibold text-primary-foreground tabular-nums">
                            {badgeCount}
                        </span>
                    )}
                </Button>
            </SheetTrigger>

            <SheetContent
                side="right"
                className="flex w-full flex-col gap-0 p-0 sm:max-w-md"
            >
                <SheetHeader className="border-b border-border px-5 py-4 pr-12">
                    <SheetTitle className="font-heading text-lg font-semibold tracking-tight">
                        Keranjang & Pesanan
                    </SheetTitle>
                    <SheetDescription className="text-xs leading-5 text-muted-foreground">
                        Lihat item yang Anda pilih atau pantau status pesanan
                        terakhir dari browser ini.
                    </SheetDescription>
                </SheetHeader>

                <div
                    role="tablist"
                    aria-label="Tab keranjang dan pesanan"
                    className="grid grid-cols-2 gap-1 border-b border-border bg-muted/40 p-2"
                >
                    <button
                        type="button"
                        role="tab"
                        aria-selected={activeTab === 'cart'}
                        onClick={() => setSelectedTab('cart')}
                        className={`inline-flex min-h-11 items-center justify-center gap-2 rounded-md px-3 text-sm font-medium transition-colors focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none motion-reduce:transition-none ${
                            activeTab === 'cart'
                                ? 'bg-background text-foreground shadow-xs'
                                : 'text-muted-foreground hover:text-foreground'
                        }`}
                    >
                        <span>Keranjang</span>
                        <span className="font-mono text-xs tabular-nums">
                            ({cartCount})
                        </span>
                    </button>
                    <button
                        type="button"
                        role="tab"
                        aria-selected={activeTab === 'orders'}
                        onClick={() => setSelectedTab('orders')}
                        className={`inline-flex min-h-11 items-center justify-center gap-2 rounded-md px-3 text-sm font-medium transition-colors focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none motion-reduce:transition-none ${
                            activeTab === 'orders'
                                ? 'bg-background text-foreground shadow-xs'
                                : 'text-muted-foreground hover:text-foreground'
                        }`}
                    >
                        <span>Riwayat</span>
                        <span className="font-mono text-xs tabular-nums">
                            ({onlineOrdering.ordersCount})
                        </span>
                    </button>
                </div>

                {activeTab === 'cart' ? (
                    <div
                        role="tabpanel"
                        className="flex min-h-0 flex-1 flex-col"
                    >
                        {!onlineOrdering.checkoutAllowed ? (
                            <div className="flex flex-1 flex-col items-center justify-center gap-4 p-6 text-center">
                                <p className="rounded-lg border border-border bg-muted p-4 text-sm leading-6 text-zinc-600 dark:text-zinc-300">
                                    Checkout online terbuka sedang dimatikan.
                                    Silakan pindai QR meja di lokasi toko untuk
                                    memesan.
                                </p>
                                <Button
                                    asChild
                                    className="min-h-11 px-5"
                                    onClick={() => setOpen(false)}
                                >
                                    <Link href={onlineOrdering.menuUrl}>
                                        Lihat Menu
                                    </Link>
                                </Button>
                            </div>
                        ) : cart.length === 0 ? (
                            <div className="flex flex-1 flex-col items-center justify-center gap-4 p-6 text-center">
                                <span className="flex size-12 items-center justify-center rounded-full bg-muted text-zinc-600 dark:text-zinc-300">
                                    <ShoppingBag
                                        className="size-5"
                                        aria-hidden="true"
                                    />
                                </span>
                                <div className="space-y-1">
                                    <p className="font-heading text-base font-semibold text-foreground">
                                        Keranjang masih kosong
                                    </p>
                                    <p className="text-sm text-muted-foreground">
                                        Pilih makanan atau minuman dari halaman
                                        menu untuk mulai memesan.
                                    </p>
                                </div>
                                <Button
                                    asChild
                                    className="min-h-11 px-5"
                                    onClick={() => setOpen(false)}
                                >
                                    <Link href={onlineOrdering.menuUrl}>
                                        Buka Menu
                                    </Link>
                                </Button>
                            </div>
                        ) : (
                            <>
                                <ul className="min-h-0 flex-1 divide-y divide-border overflow-y-auto overscroll-contain px-5">
                                    {cart.map((item) => (
                                        <li
                                            key={item.id}
                                            className="flex items-start justify-between gap-3 py-4"
                                        >
                                            <div className="min-w-0 flex-1 space-y-1">
                                                <p className="text-sm font-medium wrap-anywhere text-foreground">
                                                    {item.name}
                                                </p>
                                                <p className="font-mono text-xs text-muted-foreground tabular-nums">
                                                    {formatCurrency(item.price)}
                                                </p>
                                                <div className="flex items-center gap-1 pt-1">
                                                    <Button
                                                        type="button"
                                                        variant="outline"
                                                        size="icon"
                                                        className="size-9"
                                                        aria-label={`Kurangi ${item.name}`}
                                                        onClick={() =>
                                                            decrementItem(
                                                                item.id,
                                                            )
                                                        }
                                                    >
                                                        <Minus
                                                            className="size-3.5"
                                                            aria-hidden="true"
                                                        />
                                                    </Button>
                                                    <span className="min-w-8 text-center font-mono text-sm font-medium tabular-nums">
                                                        {item.quantity}
                                                    </span>
                                                    <Button
                                                        type="button"
                                                        variant="outline"
                                                        size="icon"
                                                        className="size-9"
                                                        aria-label={`Tambah ${item.name}`}
                                                        disabled={
                                                            item.quantity >=
                                                            Math.min(
                                                                item.stock,
                                                                MAX_PUBLIC_ITEM_QUANTITY,
                                                            )
                                                        }
                                                        onClick={() =>
                                                            incrementItem(
                                                                item.id,
                                                            )
                                                        }
                                                    >
                                                        <Plus
                                                            className="size-3.5"
                                                            aria-hidden="true"
                                                        />
                                                    </Button>
                                                    <Button
                                                        type="button"
                                                        variant="ghost"
                                                        size="icon"
                                                        className="ml-1 size-9 text-destructive hover:bg-destructive/10 hover:text-destructive dark:text-red-400"
                                                        aria-label={`Hapus ${item.name}`}
                                                        onClick={() =>
                                                            removeItem(item.id)
                                                        }
                                                    >
                                                        <Trash2
                                                            className="size-3.5"
                                                            aria-hidden="true"
                                                        />
                                                    </Button>
                                                </div>
                                            </div>
                                            <span className="shrink-0 font-mono text-sm font-semibold text-foreground tabular-nums">
                                                {formatCurrency(
                                                    item.price * item.quantity,
                                                )}
                                            </span>
                                        </li>
                                    ))}
                                </ul>

                                <div className="space-y-3 border-t border-border bg-card p-5">
                                    <dl className="space-y-1.5 text-sm">
                                        <div className="flex justify-between gap-2 text-muted-foreground">
                                            <dt>Subtotal</dt>
                                            <dd className="font-mono tabular-nums">
                                                {formatCurrency(subtotal)}
                                            </dd>
                                        </div>
                                        {taxRateDecimal > 0 && (
                                            <div className="flex justify-between gap-2 text-muted-foreground">
                                                <dt>
                                                    Estimasi {taxLabel} (
                                                    {Number(
                                                        (
                                                            taxRateDecimal * 100
                                                        ).toFixed(2),
                                                    )}
                                                    %)
                                                </dt>
                                                <dd className="font-mono tabular-nums">
                                                    {formatCurrency(taxAmount)}
                                                </dd>
                                            </div>
                                        )}
                                        <div className="flex justify-between gap-2 border-t border-border pt-2 font-semibold text-foreground">
                                            <dt>Total</dt>
                                            <dd className="font-mono tabular-nums">
                                                {formatCurrency(grandTotal)}
                                            </dd>
                                        </div>
                                    </dl>
                                    <div className="flex flex-col gap-2">
                                        <Button
                                            asChild
                                            className="min-h-11 w-full bg-emerald-700 text-white hover:bg-emerald-800 dark:bg-emerald-700 dark:hover:bg-emerald-800"
                                            onClick={() => setOpen(false)}
                                        >
                                            <Link href={checkoutUrl}>
                                                Lanjut ke Checkout
                                            </Link>
                                        </Button>
                                        <Button
                                            asChild
                                            variant="outline"
                                            className="min-h-11 w-full"
                                            onClick={() => setOpen(false)}
                                        >
                                            <Link href={onlineOrdering.menuUrl}>
                                                Tambah Menu Lain
                                            </Link>
                                        </Button>
                                    </div>
                                </div>
                            </>
                        )}
                    </div>
                ) : (
                    <div
                        role="tabpanel"
                        className="flex min-h-0 flex-1 flex-col"
                    >
                        {onlineOrdering.recentOrders.length === 0 ? (
                            <div className="flex flex-1 flex-col items-center justify-center gap-4 p-6 text-center">
                                <span className="flex size-12 items-center justify-center rounded-full bg-muted text-zinc-600 dark:text-zinc-300">
                                    <ReceiptText
                                        className="size-5"
                                        aria-hidden="true"
                                    />
                                </span>
                                <div className="space-y-1">
                                    <p className="font-heading text-base font-semibold text-foreground">
                                        Belum ada riwayat pesanan
                                    </p>
                                    <p className="text-sm text-muted-foreground">
                                        Pesanan dari browser ini atau email yang
                                        sudah diverifikasi akan tampil di sini.
                                    </p>
                                </div>
                                <div className="flex w-full max-w-xs flex-col gap-2">
                                    <Button
                                        asChild
                                        className="min-h-11 w-full"
                                        onClick={() => setOpen(false)}
                                    >
                                        <Link href={onlineOrdering.ordersUrl}>
                                            Lacak atau Pulihkan Pesanan
                                        </Link>
                                    </Button>
                                    <Button
                                        asChild
                                        variant="outline"
                                        className="min-h-11 w-full"
                                        onClick={() => setOpen(false)}
                                    >
                                        <Link href={onlineOrdering.menuUrl}>
                                            Lihat Menu
                                        </Link>
                                    </Button>
                                </div>
                            </div>
                        ) : (
                            <>
                                <ul className="min-h-0 flex-1 divide-y divide-border overflow-y-auto overscroll-contain px-5">
                                    {onlineOrdering.recentOrders.map(
                                        (order) => (
                                            <li key={order.id}>
                                                <Link
                                                    href={`/my-orders/${order.id}`}
                                                    onClick={() =>
                                                        setOpen(false)
                                                    }
                                                    className="flex min-h-11 items-center gap-3 rounded-md py-4 transition-colors hover:bg-muted/40 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none motion-reduce:transition-none"
                                                >
                                                    <div className="min-w-0 flex-1 space-y-1.5">
                                                        <div className="flex flex-wrap items-center gap-2">
                                                            <span className="font-mono text-sm font-semibold wrap-anywhere text-foreground">
                                                                #
                                                                {
                                                                    order.orderCode
                                                                }
                                                            </span>
                                                            <Badge
                                                                className={getOrderStatusBadgeClass(
                                                                    order.status,
                                                                )}
                                                            >
                                                                {ORDER_STATUS_LABELS[
                                                                    order.status
                                                                ] ??
                                                                    order.status}
                                                            </Badge>
                                                        </div>
                                                        <p className="text-xs text-muted-foreground">
                                                            {formatDateTime(
                                                                order.createdAt,
                                                            )}{' '}
                                                            ·{' '}
                                                            {order.tableNumber >
                                                            0
                                                                ? `Meja ${order.tableNumber}`
                                                                : 'Bawa pulang'}
                                                        </p>
                                                    </div>
                                                    <span className="shrink-0 font-mono text-sm font-semibold text-foreground tabular-nums">
                                                        {formatCurrency(
                                                            order.grandTotal,
                                                        )}
                                                    </span>
                                                    <ChevronRight
                                                        className="size-4 shrink-0 text-muted-foreground"
                                                        aria-hidden="true"
                                                    />
                                                </Link>
                                            </li>
                                        ),
                                    )}
                                </ul>

                                <div className="border-t border-border bg-card p-5">
                                    <Button
                                        asChild
                                        variant="outline"
                                        className="min-h-11 w-full"
                                        onClick={() => setOpen(false)}
                                    >
                                        <Link href={onlineOrdering.ordersUrl}>
                                            Lihat Semua Riwayat
                                        </Link>
                                    </Button>
                                </div>
                            </>
                        )}
                    </div>
                )}
            </SheetContent>
        </Sheet>
    );
}
