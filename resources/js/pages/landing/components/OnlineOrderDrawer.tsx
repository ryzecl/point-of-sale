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

function getDrawerStatusPillClass(status: string): string {
    switch (status.toLowerCase()) {
        case 'settlement':
        case 'served':
            return 'border border-[var(--sq-green)] bg-[var(--sq-canvas)] text-[var(--sq-green)]';
        case 'cooked':
            return 'border border-[var(--sq-blue)] bg-[var(--sq-canvas)] text-[var(--sq-blue)]';
        case 'cancel':
        case 'expire':
            return 'border border-[var(--sq-critical)] bg-[var(--sq-canvas)] text-[var(--sq-critical)]';
        default:
            return 'border border-[var(--sq-control-border)] bg-[var(--sq-cream)] text-[var(--sq-ink)]';
    }
}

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
                <button
                    type="button"
                    aria-label={`Keranjang dan riwayat pesanan${badgeCount > 0 ? `, ${badgeCount}` : ''}`}
                    className="inline-flex min-h-11 items-center gap-2 rounded-full border border-[var(--sq-control-border)] bg-[var(--sq-canvas)] px-4 text-sm font-medium text-[var(--sq-ink)] transition-colors hover:border-[var(--sq-ink)] hover:bg-[var(--sq-cream)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--sq-blue)] motion-reduce:transition-none"
                >
                    <ShoppingBag className="size-4" aria-hidden="true" />
                    <span className="hidden sm:inline">Keranjang</span>
                    {badgeCount > 0 && (
                        <span className="inline-flex min-w-5 items-center justify-center rounded-full bg-[var(--sq-ink)] px-1.5 py-0.5 font-public-mono text-xs leading-none font-medium text-[var(--sq-canvas)] tabular-nums">
                            {badgeCount}
                        </span>
                    )}
                </button>
            </SheetTrigger>

            <SheetContent
                side="right"
                className="public-square flex w-full flex-col gap-0 border-l border-[var(--sq-hairline)] bg-[var(--sq-canvas)] p-0 font-public-sans text-[var(--sq-ink)] sm:max-w-md"
            >
                <SheetHeader className="border-b border-[var(--sq-hairline)] px-6 py-5 pr-12">
                    <SheetTitle className="font-editorial text-2xl font-normal tracking-[-0.02em] text-[var(--sq-ink)]">
                        Keranjang & Pesanan
                    </SheetTitle>
                    <SheetDescription className="text-xs leading-5 text-[var(--sq-ink-muted)]">
                        Lihat item yang Anda pilih atau pantau status pesanan
                        terakhir dari browser ini.
                    </SheetDescription>
                </SheetHeader>

                <div
                    role="tablist"
                    aria-label="Tab keranjang dan pesanan"
                    className="flex gap-2 border-b border-[var(--sq-hairline)] bg-[var(--sq-cream)] p-3"
                >
                    <button
                        type="button"
                        role="tab"
                        aria-selected={activeTab === 'cart'}
                        onClick={() => setSelectedTab('cart')}
                        className={`inline-flex min-h-11 flex-1 items-center justify-center gap-2 rounded-full px-3 text-sm font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--sq-blue)] motion-reduce:transition-none ${
                            activeTab === 'cart'
                                ? 'bg-[var(--sq-ink)] text-[var(--sq-canvas)]'
                                : 'border border-[var(--sq-control-border)] bg-[var(--sq-canvas)] text-[var(--sq-ink)] hover:border-[var(--sq-ink)]'
                        }`}
                    >
                        <span>Keranjang</span>
                        <span className="font-public-mono text-xs tabular-nums">
                            ({cartCount})
                        </span>
                    </button>
                    <button
                        type="button"
                        role="tab"
                        aria-selected={activeTab === 'orders'}
                        onClick={() => setSelectedTab('orders')}
                        className={`inline-flex min-h-11 flex-1 items-center justify-center gap-2 rounded-full px-3 text-sm font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--sq-blue)] motion-reduce:transition-none ${
                            activeTab === 'orders'
                                ? 'bg-[var(--sq-ink)] text-[var(--sq-canvas)]'
                                : 'border border-[var(--sq-control-border)] bg-[var(--sq-canvas)] text-[var(--sq-ink)] hover:border-[var(--sq-ink)]'
                        }`}
                    >
                        <span>Riwayat</span>
                        <span className="font-public-mono text-xs tabular-nums">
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
                            <div className="flex flex-1 flex-col items-center justify-center gap-5 p-6 text-center">
                                <p className="rounded-[20px] bg-[var(--sq-cream)] p-5 text-sm leading-6 text-[var(--sq-ink-medium)]">
                                    Checkout online terbuka sedang dimatikan.
                                    Silakan pindai QR meja di lokasi toko untuk
                                    memesan.
                                </p>
                                <Link
                                    href={onlineOrdering.menuUrl}
                                    onClick={() => setOpen(false)}
                                    className="sq-btn-secondary"
                                >
                                    Lihat Menu
                                </Link>
                            </div>
                        ) : cart.length === 0 ? (
                            <div className="flex flex-1 flex-col items-center justify-center gap-5 p-6 text-center">
                                <span className="flex size-12 items-center justify-center rounded-full bg-[var(--sq-cream)] text-[var(--sq-ink)]">
                                    <ShoppingBag
                                        className="size-5"
                                        aria-hidden="true"
                                    />
                                </span>
                                <div className="space-y-1">
                                    <p className="text-base font-medium text-[var(--sq-ink)]">
                                        Keranjang masih kosong
                                    </p>
                                    <p className="text-sm text-[var(--sq-ink-muted)]">
                                        Pilih makanan atau minuman dari halaman
                                        menu untuk mulai memesan.
                                    </p>
                                </div>
                                <Link
                                    href={onlineOrdering.menuUrl}
                                    onClick={() => setOpen(false)}
                                    className="sq-btn-primary"
                                >
                                    Buka Menu
                                </Link>
                            </div>
                        ) : (
                            <>
                                <ul className="min-h-0 flex-1 divide-y divide-[var(--sq-hairline)] overflow-y-auto overscroll-contain px-6">
                                    {cart.map((item) => (
                                        <li
                                            key={item.id}
                                            className="flex items-start justify-between gap-3 py-4"
                                        >
                                            <div className="min-w-0 flex-1 space-y-1.5">
                                                <p className="text-sm font-medium wrap-anywhere text-[var(--sq-ink)]">
                                                    {item.name}
                                                </p>
                                                <p className="font-public-mono text-xs text-[var(--sq-ink-muted)] tabular-nums">
                                                    {formatCurrency(item.price)}
                                                </p>
                                                <div className="flex items-center gap-1.5 pt-1">
                                                    <button
                                                        type="button"
                                                        aria-label={`Kurangi ${item.name}`}
                                                        onClick={() =>
                                                            decrementItem(
                                                                item.id,
                                                            )
                                                        }
                                                        className="inline-flex size-11 items-center justify-center rounded-full border border-[var(--sq-control-border)] bg-[var(--sq-canvas)] text-[var(--sq-ink)] transition-colors hover:border-[var(--sq-ink)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--sq-blue)] motion-reduce:transition-none"
                                                    >
                                                        <Minus
                                                            className="size-4"
                                                            aria-hidden="true"
                                                        />
                                                    </button>
                                                    <span className="min-w-8 text-center font-public-mono text-sm font-medium tabular-nums">
                                                        {item.quantity}
                                                    </span>
                                                    <button
                                                        type="button"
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
                                                        className="inline-flex size-11 items-center justify-center rounded-full border border-[var(--sq-control-border)] bg-[var(--sq-canvas)] text-[var(--sq-ink)] transition-colors hover:border-[var(--sq-ink)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--sq-blue)] disabled:pointer-events-none disabled:opacity-45 motion-reduce:transition-none"
                                                    >
                                                        <Plus
                                                            className="size-4"
                                                            aria-hidden="true"
                                                        />
                                                    </button>
                                                    <button
                                                        type="button"
                                                        aria-label={`Hapus ${item.name}`}
                                                        onClick={() =>
                                                            removeItem(item.id)
                                                        }
                                                        className="ml-1 inline-flex size-11 items-center justify-center rounded-full text-[var(--sq-critical)] transition-colors hover:bg-[var(--sq-cream)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--sq-blue)] motion-reduce:transition-none"
                                                    >
                                                        <Trash2
                                                            className="size-4"
                                                            aria-hidden="true"
                                                        />
                                                    </button>
                                                </div>
                                            </div>
                                            <span className="shrink-0 font-public-mono text-sm font-medium text-[var(--sq-ink)] tabular-nums">
                                                {formatCurrency(
                                                    item.price * item.quantity,
                                                )}
                                            </span>
                                        </li>
                                    ))}
                                </ul>

                                <div className="space-y-4 border-t border-[var(--sq-hairline)] bg-[var(--sq-cream)] p-6">
                                    <dl className="space-y-1.5 text-sm">
                                        <div className="flex justify-between gap-2 text-[var(--sq-ink-muted)]">
                                            <dt>Subtotal</dt>
                                            <dd className="font-public-mono tabular-nums">
                                                {formatCurrency(subtotal)}
                                            </dd>
                                        </div>
                                        {taxRateDecimal > 0 && (
                                            <div className="flex justify-between gap-2 text-[var(--sq-ink-muted)]">
                                                <dt>
                                                    Estimasi {taxLabel} (
                                                    {Number(
                                                        (
                                                            taxRateDecimal * 100
                                                        ).toFixed(2),
                                                    )}
                                                    %)
                                                </dt>
                                                <dd className="font-public-mono tabular-nums">
                                                    {formatCurrency(taxAmount)}
                                                </dd>
                                            </div>
                                        )}
                                        <div className="flex justify-between gap-2 border-t border-[var(--sq-hairline)] pt-2.5 text-base font-medium text-[var(--sq-ink)]">
                                            <dt>Total</dt>
                                            <dd className="font-public-mono tabular-nums">
                                                {formatCurrency(grandTotal)}
                                            </dd>
                                        </div>
                                    </dl>
                                    <div className="flex flex-col gap-2">
                                        <Link
                                            href={checkoutUrl}
                                            onClick={() => setOpen(false)}
                                            className="sq-btn-primary w-full"
                                        >
                                            Lanjut ke Checkout
                                        </Link>
                                        <Link
                                            href={onlineOrdering.menuUrl}
                                            onClick={() => setOpen(false)}
                                            className="sq-btn-secondary w-full"
                                        >
                                            Tambah Menu Lain
                                        </Link>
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
                            <div className="flex flex-1 flex-col items-center justify-center gap-5 p-6 text-center">
                                <span className="flex size-12 items-center justify-center rounded-full bg-[var(--sq-cream)] text-[var(--sq-ink)]">
                                    <ReceiptText
                                        className="size-5"
                                        aria-hidden="true"
                                    />
                                </span>
                                <div className="space-y-1">
                                    <p className="text-base font-medium text-[var(--sq-ink)]">
                                        Belum ada riwayat pesanan
                                    </p>
                                    <p className="text-sm text-[var(--sq-ink-muted)]">
                                        Pesanan dari browser ini atau email yang
                                        sudah diverifikasi akan tampil di sini.
                                    </p>
                                </div>
                                <div className="flex w-full max-w-xs flex-col gap-2">
                                    <Link
                                        href={onlineOrdering.ordersUrl}
                                        onClick={() => setOpen(false)}
                                        className="sq-btn-primary w-full"
                                    >
                                        Lacak atau Pulihkan Pesanan
                                    </Link>
                                    <Link
                                        href={onlineOrdering.menuUrl}
                                        onClick={() => setOpen(false)}
                                        className="sq-btn-secondary w-full"
                                    >
                                        Lihat Menu
                                    </Link>
                                </div>
                            </div>
                        ) : (
                            <>
                                <ul className="min-h-0 flex-1 divide-y divide-[var(--sq-hairline)] overflow-y-auto overscroll-contain px-6">
                                    {onlineOrdering.recentOrders.map(
                                        (order) => (
                                            <li key={order.id}>
                                                <Link
                                                    href={`/my-orders/${order.id}`}
                                                    onClick={() =>
                                                        setOpen(false)
                                                    }
                                                    className="flex min-h-11 items-center gap-3 py-4 transition-colors hover:text-[var(--sq-blue)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--sq-blue)] motion-reduce:transition-none"
                                                >
                                                    <div className="min-w-0 flex-1 space-y-1.5">
                                                        <div className="flex flex-wrap items-center gap-2">
                                                            <span className="font-public-mono text-sm font-medium wrap-anywhere text-[var(--sq-ink)]">
                                                                #
                                                                {
                                                                    order.orderCode
                                                                }
                                                            </span>
                                                            <span
                                                                className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ${getDrawerStatusPillClass(order.status)}`}
                                                            >
                                                                {ORDER_STATUS_LABELS[
                                                                    order.status
                                                                ] ??
                                                                    order.status}
                                                            </span>
                                                        </div>
                                                        <p className="text-xs text-[var(--sq-ink-muted)]">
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
                                                    <span className="shrink-0 font-public-mono text-sm font-medium text-[var(--sq-ink)] tabular-nums">
                                                        {formatCurrency(
                                                            order.grandTotal,
                                                        )}
                                                    </span>
                                                    <ChevronRight
                                                        className="size-4 shrink-0 text-[var(--sq-ink-muted)]"
                                                        aria-hidden="true"
                                                    />
                                                </Link>
                                            </li>
                                        ),
                                    )}
                                </ul>

                                <div className="border-t border-[var(--sq-hairline)] bg-[var(--sq-cream)] p-6">
                                    <Link
                                        href={onlineOrdering.ordersUrl}
                                        onClick={() => setOpen(false)}
                                        className="sq-btn-secondary w-full"
                                    >
                                        Lihat Semua Riwayat
                                    </Link>
                                </div>
                            </>
                        )}
                    </div>
                )}
            </SheetContent>
        </Sheet>
    );
}
