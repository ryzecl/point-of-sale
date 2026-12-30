import {
    AlertCircle,
    Check,
    Minus,
    Plus,
    ReceiptText,
    RotateCcw,
    ShoppingBag,
    Trash2,
} from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { formatCurrency } from '@/lib/format-utils';
import {
    getOrderStatusBadgeClass,
    getStockBadgeClass,
} from '@/lib/status-styles';

type CategoryName = 'Semua' | 'Minuman' | 'Makanan' | 'Roti & Kue';
type PaymentMethod = 'cash' | 'transfer';
type DemoOrderStatus =
    'pending' | 'settlement' | 'cooked' | 'served' | 'cancel';
type RightPaneTab = 'cart' | 'receipt';

interface DemoMenuItem {
    id: number;
    name: string;
    category: Exclude<CategoryName, 'Semua'>;
    price: number;
    stock: number;
    minStock: number;
}

interface CartEntry {
    itemId: number;
    quantity: number;
}

interface DemoOrder {
    orderCode: string;
    tableNumber: number;
    createdAt: string;
    paymentMethod: PaymentMethod;
    paymentAmount: number;
    changeAmount: number;
    subtotal: number;
    tax: number;
    grandTotal: number;
    status: DemoOrderStatus;
    items: Array<{
        itemId: number;
        name: string;
        quantity: number;
        price: number;
        total: number;
    }>;
}

const TAX_RATE = 0.1;
const CATEGORIES: CategoryName[] = [
    'Semua',
    'Minuman',
    'Makanan',
    'Roti & Kue',
];

const INITIAL_MENU_ITEMS: DemoMenuItem[] = [
    {
        id: 1,
        name: 'Kopi Susu Gula Aren',
        category: 'Minuman',
        price: 24000,
        stock: 4,
        minStock: 3,
    },
    {
        id: 2,
        name: 'Matcha Oat Latte',
        category: 'Minuman',
        price: 32000,
        stock: 8,
        minStock: 3,
    },
    {
        id: 3,
        name: 'Croissant Mentega',
        category: 'Roti & Kue',
        price: 28000,
        stock: 2,
        minStock: 3,
    },
    {
        id: 4,
        name: 'Nasi Ayam Sambal Matah',
        category: 'Makanan',
        price: 38000,
        stock: 6,
        minStock: 3,
    },
    {
        id: 5,
        name: 'Americano Dingin',
        category: 'Minuman',
        price: 22000,
        stock: 5,
        minStock: 3,
    },
    {
        id: 6,
        name: 'Brownies Fudge',
        category: 'Roti & Kue',
        price: 25000,
        stock: 0,
        minStock: 3,
    },
];

const STATUS_LABELS: Record<DemoOrderStatus, string> = {
    pending: 'Pending',
    settlement: 'Settlement',
    cooked: 'Cooked',
    served: 'Served',
    cancel: 'Cancel',
};

const WORKFLOW_STEPS: Array<{ status: DemoOrderStatus; label: string }> = [
    { status: 'pending', label: 'Pending' },
    { status: 'settlement', label: 'Settlement' },
    { status: 'cooked', label: 'Cooked' },
    { status: 'served', label: 'Served' },
];

function getStockLabel(stock: number, minStock: number): string {
    if (stock <= 0) {
        return 'Habis';
    }

    if (stock <= minStock) {
        return `Stok menipis: ${stock}`;
    }

    return `Sisa ${stock}`;
}

export default function InteractivePosDemo({ appName }: { appName: string }) {
    const [menuItems, setMenuItems] = useState<DemoMenuItem[]>(() =>
        INITIAL_MENU_ITEMS.map((item) => ({ ...item })),
    );
    const [selectedCategory, setSelectedCategory] =
        useState<CategoryName>('Semua');
    const [cart, setCart] = useState<CartEntry[]>([]);
    const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('cash');
    const [cashInput, setCashInput] = useState<string>('');
    const [cashError, setCashError] = useState<string | null>(null);
    const [activeTab, setActiveTab] = useState<RightPaneTab>('cart');
    const [activeOrder, setActiveOrder] = useState<DemoOrder | null>(null);
    const [statusNotice, setStatusNotice] = useState<string | null>(null);
    const [orderCounter, setOrderCounter] = useState<number>(1);
    const [isProcessing, setIsProcessing] = useState<boolean>(false);
    const processingTimerRef = useRef<number | null>(null);

    useEffect(() => {
        return () => {
            if (processingTimerRef.current !== null) {
                window.clearTimeout(processingTimerRef.current);
            }
        };
    }, []);

    const filteredMenu = useMemo(() => {
        if (selectedCategory === 'Semua') {
            return menuItems;
        }

        return menuItems.filter((item) => item.category === selectedCategory);
    }, [menuItems, selectedCategory]);

    const cartMap = useMemo(() => {
        const map = new Map<number, number>();

        for (const entry of cart) {
            map.set(entry.itemId, entry.quantity);
        }

        return map;
    }, [cart]);

    const cartDetails = useMemo(() => {
        return cart
            .map((entry) => {
                const item = menuItems.find((m) => m.id === entry.itemId);

                if (!item) {
                    return null;
                }

                return {
                    item,
                    quantity: entry.quantity,
                    lineTotal: item.price * entry.quantity,
                };
            })
            .filter(
                (
                    row,
                ): row is {
                    item: DemoMenuItem;
                    quantity: number;
                    lineTotal: number;
                } => row !== null,
            );
    }, [cart, menuItems]);

    const totalQuantity = useMemo(() => {
        return cart.reduce((sum, entry) => sum + entry.quantity, 0);
    }, [cart]);

    const subtotal = useMemo(() => {
        return cartDetails.reduce((sum, row) => sum + row.lineTotal, 0);
    }, [cartDetails]);

    const tax = useMemo(() => subtotal * TAX_RATE, [subtotal]);
    const grandTotal = useMemo(() => subtotal + tax, [subtotal, tax]);

    const parsedCash = useMemo(() => {
        const normalized = cashInput.trim();

        if (normalized === '') {
            return 0;
        }

        const value = Number(normalized);

        if (!Number.isFinite(value) || value < 0) {
            return 0;
        }

        return Math.floor(value);
    }, [cashInput]);

    const cashShortfall = grandTotal - parsedCash;
    const isCashInsufficient =
        paymentMethod === 'cash' &&
        cartDetails.length > 0 &&
        cashInput.trim() !== '' &&
        parsedCash < grandTotal;
    const changeAmount =
        paymentMethod === 'cash' && parsedCash >= grandTotal
            ? parsedCash - grandTotal
            : 0;

    const addToCart = (itemId: number) => {
        const item = menuItems.find((m) => m.id === itemId);

        if (!item || item.stock <= 0) {
            return;
        }

        setCashError(null);
        setStatusNotice(null);
        setActiveTab('cart');

        setCart((prev) => {
            const existing = prev.find((entry) => entry.itemId === itemId);

            if (existing) {
                if (existing.quantity >= item.stock) {
                    return prev;
                }

                return prev.map((entry) =>
                    entry.itemId === itemId
                        ? { ...entry, quantity: entry.quantity + 1 }
                        : entry,
                );
            }

            return [...prev, { itemId, quantity: 1 }];
        });
    };

    const decrementCart = (itemId: number) => {
        setCashError(null);

        setCart((prev) => {
            const existing = prev.find((entry) => entry.itemId === itemId);

            if (!existing) {
                return prev;
            }

            if (existing.quantity <= 1) {
                return prev.filter((entry) => entry.itemId !== itemId);
            }

            return prev.map((entry) =>
                entry.itemId === itemId
                    ? { ...entry, quantity: entry.quantity - 1 }
                    : entry,
            );
        });
    };

    const removeFromCart = (itemId: number) => {
        setCashError(null);
        setCart((prev) => prev.filter((entry) => entry.itemId !== itemId));
    };

    const fillSampleOrder = () => {
        const candidates = [1, 3];
        const entries: CartEntry[] = [];

        for (const id of candidates) {
            const found = menuItems.find((item) => item.id === id);

            if (found && found.stock > 0) {
                entries.push({ itemId: id, quantity: 1 });
            }
        }

        if (entries.length === 0) {
            const fallback = menuItems.find((item) => item.stock > 0);

            if (fallback) {
                entries.push({ itemId: fallback.id, quantity: 1 });
            }
        }

        if (entries.length === 0) {
            return;
        }

        setCashError(null);
        setStatusNotice(null);
        setCart(entries);
    };

    const handleResetSimulation = () => {
        if (processingTimerRef.current !== null) {
            window.clearTimeout(processingTimerRef.current);
            processingTimerRef.current = null;
        }

        setIsProcessing(false);
        setMenuItems(INITIAL_MENU_ITEMS.map((item) => ({ ...item })));
        setSelectedCategory('Semua');
        setCart([]);
        setPaymentMethod('cash');
        setCashInput('');
        setCashError(null);
        setActiveTab('cart');
        setActiveOrder(null);
        setStatusNotice(null);
        setOrderCounter(1);
    };

    const handleProcessOrder = () => {
        if (cartDetails.length === 0 || isProcessing) {
            return;
        }

        const effectiveCash =
            paymentMethod === 'cash' ? parsedCash : grandTotal;

        if (paymentMethod === 'cash' && effectiveCash < grandTotal) {
            setCashError(
                `Nominal tunai kurang ${formatCurrency(grandTotal - effectiveCash)}. Naikkan nominal bayar atau pilih Uang Pas.`,
            );

            return;
        }

        setCashError(null);
        setStatusNotice(null);
        setIsProcessing(true);

        const orderSnapshot = cartDetails.map((row) => ({
            itemId: row.item.id,
            name: row.item.name,
            quantity: row.quantity,
            price: row.item.price,
            total: row.lineTotal + row.lineTotal * TAX_RATE,
        }));

        const nextCode = `TRX-DEMO-${String(orderCounter).padStart(4, '0')}`;
        const nextStatus: DemoOrderStatus =
            paymentMethod === 'cash' ? 'settlement' : 'pending';
        const nowIso = new Date().toISOString();
        const computedChange =
            paymentMethod === 'cash' ? effectiveCash - grandTotal : 0;

        processingTimerRef.current = window.setTimeout(() => {
            setMenuItems((prev) =>
                prev.map((item) => {
                    const ordered = orderSnapshot.find(
                        (line) => line.itemId === item.id,
                    );

                    if (!ordered) {
                        return item;
                    }

                    return {
                        ...item,
                        stock: Math.max(0, item.stock - ordered.quantity),
                    };
                }),
            );

            setActiveOrder({
                orderCode: nextCode,
                tableNumber: 4,
                createdAt: nowIso,
                paymentMethod,
                paymentAmount: effectiveCash,
                changeAmount: computedChange,
                subtotal,
                tax,
                grandTotal,
                status: nextStatus,
                items: orderSnapshot,
            });

            setOrderCounter((prev) => prev + 1);
            setCart([]);
            setCashInput('');
            setIsProcessing(false);
            setActiveTab('receipt');
            setStatusNotice(
                nextStatus === 'settlement'
                    ? 'Pembayaran tunai terkonfirmasi. Pesanan masuk ke antrean dapur.'
                    : 'Pesanan QRIS / Transfer dibuat dengan status Pending menunggu konfirmasi webhook.',
            );
            processingTimerRef.current = null;
        }, 350);
    };

    const handleAdvanceOrder = (nextStatus: DemoOrderStatus) => {
        if (!activeOrder) {
            return;
        }

        if (nextStatus === 'cancel' && activeOrder.status === 'pending') {
            setMenuItems((prev) =>
                prev.map((item) => {
                    const ordered = activeOrder.items.find(
                        (line) => line.itemId === item.id,
                    );

                    if (!ordered) {
                        return item;
                    }

                    return {
                        ...item,
                        stock: item.stock + ordered.quantity,
                    };
                }),
            );

            setActiveOrder({ ...activeOrder, status: 'cancel' });
            setStatusNotice(
                'Pesanan dibatalkan dan stok dikembalikan ke katalog.',
            );

            return;
        }

        setActiveOrder({ ...activeOrder, status: nextStatus });

        if (nextStatus === 'settlement') {
            setStatusNotice(
                'Webhook Midtrans terkonfirmasi. Status pesanan menjadi Settlement.',
            );
        } else if (nextStatus === 'cooked') {
            setStatusNotice(
                'Koki menandai pesanan selesai dimasak. Siap diantar ke meja pelanggan.',
            );
        } else if (nextStatus === 'served') {
            setStatusNotice(
                'Pesanan telah diantar ke meja. Siklus transaksi selesai.',
            );
        }
    };

    const activeStepIndex = activeOrder
        ? WORKFLOW_STEPS.findIndex((step) => step.status === activeOrder.status)
        : -1;

    return (
        <div className="overflow-hidden rounded-xl border border-border bg-card surface-ring">
            <div className="flex flex-wrap items-center justify-between gap-3 bg-zinc-950 px-4 py-3 text-zinc-50 sm:px-5 dark:border-b dark:border-zinc-800 dark:bg-zinc-900">
                <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                    <span className="font-mono text-xs font-semibold tracking-tight text-emerald-400">
                        Mode Simulasi Interaktif
                    </span>
                    <span className="hidden text-zinc-500 sm:inline">/</span>
                    <span className="text-xs text-zinc-300">
                        Data contoh lokal, bukan transaksi toko asli
                    </span>
                </div>
                <Button
                    type="button"
                    variant="outline"
                    onClick={handleResetSimulation}
                    className="h-11 gap-2 border-zinc-700 bg-zinc-900 px-3.5 text-xs font-medium text-zinc-100 hover:bg-zinc-800 hover:text-white dark:border-zinc-700 dark:bg-zinc-950 dark:hover:bg-zinc-800"
                >
                    <RotateCcw className="size-3.5" aria-hidden="true" />
                    Reset Simulasi
                </Button>
            </div>

            <div className="grid lg:grid-cols-12">
                <div className="min-w-0 p-4 sm:p-6 lg:col-span-7">
                    <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                        <div>
                            <h2 className="font-heading text-base font-semibold tracking-tight text-foreground">
                                Katalog Menu Contoh
                            </h2>
                            <p className="mt-0.5 text-xs text-muted-foreground">
                                Klik menu untuk masuk ke keranjang. Jumlah
                                dibatasi sesuai stok tersisa.
                            </p>
                        </div>
                        <span className="font-mono text-xs text-muted-foreground tabular-nums">
                            PPN 10% otomatis
                        </span>
                    </div>

                    <div
                        role="group"
                        aria-label="Filter kategori menu simulasi"
                        className="mt-4 flex flex-wrap gap-2"
                    >
                        {CATEGORIES.map((category) => {
                            const isSelected = selectedCategory === category;

                            return (
                                <button
                                    key={category}
                                    type="button"
                                    aria-pressed={isSelected}
                                    onClick={() =>
                                        setSelectedCategory(category)
                                    }
                                    className={`inline-flex min-h-11 items-center rounded-md border px-3.5 text-sm font-medium transition-colors focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none motion-reduce:transition-none ${
                                        isSelected
                                            ? 'border-primary bg-primary text-primary-foreground'
                                            : 'border-border bg-background text-zinc-700 hover:bg-muted hover:text-foreground dark:text-zinc-200'
                                    }`}
                                >
                                    {category}
                                </button>
                            );
                        })}
                    </div>

                    <div className="mt-4 grid gap-3 sm:grid-cols-2">
                        {filteredMenu.map((item) => {
                            const inCartQty = cartMap.get(item.id) ?? 0;
                            const isOutOfStock = item.stock <= 0;
                            const reachedStockLimit = inCartQty >= item.stock;

                            return (
                                <article
                                    key={item.id}
                                    className={`flex flex-col justify-between gap-3 rounded-lg border p-4 transition-colors motion-reduce:transition-none ${
                                        isOutOfStock
                                            ? 'border-border bg-muted/60'
                                            : inCartQty > 0
                                              ? 'border-zinc-900 bg-background dark:border-zinc-300'
                                              : 'border-border bg-background'
                                    }`}
                                >
                                    <div className="min-w-0">
                                        <div className="flex items-start justify-between gap-2">
                                            <span className="text-xs font-medium text-zinc-600 dark:text-zinc-300">
                                                {item.category}
                                            </span>
                                            <Badge
                                                className={`shrink-0 font-mono text-[11px] font-medium tabular-nums ${getStockBadgeClass(item.stock, item.minStock)}`}
                                            >
                                                {getStockLabel(
                                                    item.stock,
                                                    item.minStock,
                                                )}
                                            </Badge>
                                        </div>
                                        <h3 className="mt-2 font-heading text-sm font-semibold text-foreground sm:text-base">
                                            {item.name}
                                        </h3>
                                        <p className="mt-1 font-mono text-sm font-semibold text-foreground tabular-nums">
                                            {formatCurrency(item.price)}
                                        </p>
                                    </div>

                                    {isOutOfStock ? (
                                        <Button
                                            type="button"
                                            disabled
                                            variant="outline"
                                            className="h-11 w-full text-sm font-medium"
                                        >
                                            Stok Habis
                                        </Button>
                                    ) : inCartQty > 0 ? (
                                        <div className="flex items-center justify-between gap-2">
                                            <Button
                                                type="button"
                                                variant="outline"
                                                size="icon"
                                                className="h-11 w-11 shrink-0"
                                                onClick={() =>
                                                    decrementCart(item.id)
                                                }
                                                aria-label={`Kurangi ${item.name}`}
                                            >
                                                <Minus
                                                    className="size-4"
                                                    aria-hidden="true"
                                                />
                                            </Button>
                                            <span className="font-mono text-sm font-semibold text-foreground tabular-nums">
                                                {inCartQty} di keranjang
                                            </span>
                                            <Button
                                                type="button"
                                                variant="outline"
                                                size="icon"
                                                className="h-11 w-11 shrink-0"
                                                disabled={reachedStockLimit}
                                                onClick={() =>
                                                    addToCart(item.id)
                                                }
                                                aria-label={`Tambah ${item.name}`}
                                            >
                                                <Plus
                                                    className="size-4"
                                                    aria-hidden="true"
                                                />
                                            </Button>
                                        </div>
                                    ) : (
                                        <Button
                                            type="button"
                                            variant="outline"
                                            onClick={() => addToCart(item.id)}
                                            className="h-11 w-full gap-1.5 font-medium"
                                        >
                                            <Plus
                                                className="size-4"
                                                aria-hidden="true"
                                            />
                                            Tambah ke Keranjang
                                        </Button>
                                    )}
                                </article>
                            );
                        })}
                    </div>
                </div>

                <div className="flex min-w-0 flex-col border-t border-border bg-muted/40 lg:col-span-5 lg:border-t-0 lg:border-l">
                    <div
                        role="tablist"
                        aria-label="Panel transaksi simulasi"
                        className="grid grid-cols-2 border-b border-border bg-background"
                    >
                        <button
                            id="demo-tab-cart"
                            type="button"
                            role="tab"
                            aria-selected={activeTab === 'cart'}
                            aria-controls="demo-panel-cart"
                            onClick={() => setActiveTab('cart')}
                            className={`flex min-h-11 items-center justify-center gap-2 border-b-2 px-3 py-3 text-sm font-medium transition-colors focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none motion-reduce:transition-none ${
                                activeTab === 'cart'
                                    ? 'border-foreground text-foreground'
                                    : 'border-transparent text-zinc-600 hover:text-foreground dark:text-zinc-300'
                            }`}
                        >
                            <ShoppingBag
                                className="size-4 shrink-0"
                                aria-hidden="true"
                            />
                            <span>Keranjang</span>
                            <span className="font-mono text-xs tabular-nums">
                                ({totalQuantity})
                            </span>
                        </button>
                        <button
                            id="demo-tab-receipt"
                            type="button"
                            role="tab"
                            aria-selected={activeTab === 'receipt'}
                            aria-controls="demo-panel-receipt"
                            onClick={() => setActiveTab('receipt')}
                            className={`flex min-h-11 items-center justify-center gap-2 border-b-2 px-3 py-3 text-sm font-medium transition-colors focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none motion-reduce:transition-none ${
                                activeTab === 'receipt'
                                    ? 'border-foreground text-foreground'
                                    : 'border-transparent text-zinc-600 hover:text-foreground dark:text-zinc-300'
                            }`}
                        >
                            <ReceiptText
                                className="size-4 shrink-0"
                                aria-hidden="true"
                            />
                            <span>Struk &amp; Antrean</span>
                            {activeOrder && (
                                <span
                                    className="size-2 shrink-0 rounded-full bg-emerald-600 dark:bg-emerald-400"
                                    aria-hidden="true"
                                />
                            )}
                        </button>
                    </div>

                    {activeTab === 'cart' ? (
                        <div
                            id="demo-panel-cart"
                            role="tabpanel"
                            aria-labelledby="demo-tab-cart"
                            className="flex flex-1 flex-col gap-4 p-4 sm:p-6"
                        >
                            {cartDetails.length === 0 ? (
                                <div className="flex flex-1 flex-col items-start justify-center rounded-lg border border-dashed border-border bg-card p-5">
                                    <p className="font-heading text-sm font-semibold text-foreground">
                                        Keranjang masih kosong
                                    </p>
                                    <p className="mt-1.5 text-sm leading-6 text-muted-foreground">
                                        Pilih menu di sebelah kiri untuk
                                        menghitung PPN 10% dan mencetak struk
                                        contoh.
                                    </p>
                                    <Button
                                        type="button"
                                        variant="outline"
                                        onClick={fillSampleOrder}
                                        className="mt-4 h-11 font-medium"
                                    >
                                        Isi 2 Menu Contoh
                                    </Button>
                                </div>
                            ) : (
                                <>
                                    <ul className="divide-y divide-border rounded-lg border border-border bg-card">
                                        {cartDetails.map((row) => (
                                            <li
                                                key={row.item.id}
                                                className="flex flex-col gap-2.5 p-3.5 sm:flex-row sm:items-center sm:justify-between"
                                            >
                                                <div className="min-w-0">
                                                    <p className="truncate text-sm font-medium text-foreground">
                                                        {row.item.name}
                                                    </p>
                                                    <p className="font-mono text-xs text-muted-foreground tabular-nums">
                                                        {row.quantity} x{' '}
                                                        {formatCurrency(
                                                            row.item.price,
                                                        )}
                                                    </p>
                                                </div>
                                                <div className="flex items-center justify-between gap-2 sm:justify-end">
                                                    <span className="font-mono text-sm font-semibold text-foreground tabular-nums">
                                                        {formatCurrency(
                                                            row.lineTotal,
                                                        )}
                                                    </span>
                                                    <Button
                                                        type="button"
                                                        variant="ghost"
                                                        size="icon"
                                                        className="h-11 w-11 shrink-0 text-zinc-600 hover:text-destructive dark:text-zinc-300 dark:hover:text-red-400"
                                                        onClick={() =>
                                                            removeFromCart(
                                                                row.item.id,
                                                            )
                                                        }
                                                        aria-label={`Hapus ${row.item.name} dari keranjang`}
                                                    >
                                                        <Trash2
                                                            className="size-4"
                                                            aria-hidden="true"
                                                        />
                                                    </Button>
                                                </div>
                                            </li>
                                        ))}
                                    </ul>

                                    <div className="space-y-2 rounded-lg border border-border bg-card p-4 font-mono text-sm tabular-nums">
                                        <div className="flex items-center justify-between text-muted-foreground">
                                            <span>Subtotal</span>
                                            <span>
                                                {formatCurrency(subtotal)}
                                            </span>
                                        </div>
                                        <div className="flex items-center justify-between text-muted-foreground">
                                            <span>PPN (10%)</span>
                                            <span>{formatCurrency(tax)}</span>
                                        </div>
                                        <div className="flex items-center justify-between border-t border-border pt-2.5 text-base font-bold text-foreground">
                                            <span>Total Bayar</span>
                                            <span>
                                                {formatCurrency(grandTotal)}
                                            </span>
                                        </div>
                                    </div>

                                    <div>
                                        <p className="mb-2 text-xs font-medium text-zinc-700 dark:text-zinc-200">
                                            Metode Pembayaran
                                        </p>
                                        <div className="grid grid-cols-2 gap-2">
                                            <button
                                                type="button"
                                                aria-pressed={
                                                    paymentMethod === 'cash'
                                                }
                                                onClick={() => {
                                                    setPaymentMethod('cash');
                                                    setCashError(null);
                                                }}
                                                className={`min-h-11 rounded-md border px-3 text-sm font-medium transition-colors focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none motion-reduce:transition-none ${
                                                    paymentMethod === 'cash'
                                                        ? 'border-primary bg-primary text-primary-foreground'
                                                        : 'border-border bg-card text-foreground hover:bg-muted'
                                                }`}
                                            >
                                                Tunai
                                            </button>
                                            <button
                                                type="button"
                                                aria-pressed={
                                                    paymentMethod === 'transfer'
                                                }
                                                onClick={() => {
                                                    setPaymentMethod(
                                                        'transfer',
                                                    );
                                                    setCashError(null);
                                                }}
                                                className={`min-h-11 rounded-md border px-3 text-sm font-medium transition-colors focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none motion-reduce:transition-none ${
                                                    paymentMethod === 'transfer'
                                                        ? 'border-primary bg-primary text-primary-foreground'
                                                        : 'border-border bg-card text-foreground hover:bg-muted'
                                                }`}
                                            >
                                                QRIS / Transfer
                                            </button>
                                        </div>
                                    </div>

                                    {paymentMethod === 'cash' ? (
                                        <div className="space-y-2.5">
                                            <label
                                                htmlFor="demo-cash-input"
                                                className="block text-xs font-medium text-zinc-700 dark:text-zinc-200"
                                            >
                                                Nominal Tunai Diterima
                                            </label>
                                            <Input
                                                id="demo-cash-input"
                                                type="number"
                                                min={0}
                                                step={1000}
                                                inputMode="numeric"
                                                value={cashInput}
                                                onChange={(event) => {
                                                    setCashInput(
                                                        event.target.value,
                                                    );
                                                    setCashError(null);
                                                }}
                                                placeholder={`Minimal ${grandTotal}`}
                                                aria-invalid={
                                                    isCashInsufficient ||
                                                    Boolean(cashError)
                                                }
                                                className="h-11 bg-card font-mono text-base tabular-nums md:text-sm"
                                            />
                                            <div className="flex flex-wrap gap-2">
                                                <Button
                                                    type="button"
                                                    variant="outline"
                                                    onClick={() => {
                                                        setCashInput(
                                                            String(grandTotal),
                                                        );
                                                        setCashError(null);
                                                    }}
                                                    className="h-11 px-3 text-xs font-medium"
                                                >
                                                    Uang Pas
                                                </Button>
                                                <Button
                                                    type="button"
                                                    variant="outline"
                                                    onClick={() => {
                                                        setCashInput('50000');
                                                        setCashError(null);
                                                    }}
                                                    className="h-11 px-3 font-mono text-xs tabular-nums"
                                                >
                                                    Rp 50.000
                                                </Button>
                                                <Button
                                                    type="button"
                                                    variant="outline"
                                                    onClick={() => {
                                                        setCashInput('100000');
                                                        setCashError(null);
                                                    }}
                                                    className="h-11 px-3 font-mono text-xs tabular-nums"
                                                >
                                                    Rp 100.000
                                                </Button>
                                            </div>

                                            {(isCashInsufficient ||
                                                cashError) && (
                                                <div
                                                    role="alert"
                                                    className="flex items-start gap-2 rounded-md border border-red-200 bg-red-50 p-3 text-xs text-red-900 dark:border-red-900/60 dark:bg-red-950/60 dark:text-red-200"
                                                >
                                                    <AlertCircle
                                                        className="mt-0.5 size-4 shrink-0"
                                                        aria-hidden="true"
                                                    />
                                                    <span>
                                                        {cashError ??
                                                            `Nominal tunai kurang ${formatCurrency(cashShortfall)}. Naikkan nominal bayar atau pilih Uang Pas.`}
                                                    </span>
                                                </div>
                                            )}

                                            {!isCashInsufficient &&
                                                cashInput.trim() !== '' &&
                                                parsedCash >= grandTotal && (
                                                    <div className="flex items-center justify-between rounded-md border border-emerald-200 bg-emerald-50 px-3 py-2.5 text-xs text-emerald-900 dark:border-emerald-900/60 dark:bg-emerald-950/60 dark:text-emerald-200">
                                                        <span>Kembalian</span>
                                                        <span className="font-mono font-semibold tabular-nums">
                                                            {formatCurrency(
                                                                changeAmount,
                                                            )}
                                                        </span>
                                                    </div>
                                                )}
                                        </div>
                                    ) : (
                                        <p className="rounded-md border border-border bg-card p-3 text-xs leading-5 text-muted-foreground">
                                            Pesanan dibuat dengan status Pending
                                            sampai simulasi webhook Midtrans
                                            dikonfirmasi atau dibatalkan.
                                        </p>
                                    )}

                                    <Button
                                        type="button"
                                        disabled={isProcessing}
                                        aria-busy={isProcessing}
                                        onClick={handleProcessOrder}
                                        className="mt-auto h-11 w-full bg-emerald-700 font-semibold text-white hover:bg-emerald-800 dark:bg-emerald-700 dark:text-white dark:hover:bg-emerald-600"
                                    >
                                        {isProcessing
                                            ? 'Memproses pesanan…'
                                            : 'Proses Pesanan Simulasi'}
                                    </Button>
                                </>
                            )}
                        </div>
                    ) : (
                        <div
                            id="demo-panel-receipt"
                            role="tabpanel"
                            aria-labelledby="demo-tab-receipt"
                            className="flex flex-1 flex-col gap-4 p-4 sm:p-6"
                        >
                            {!activeOrder ? (
                                <div className="flex flex-1 flex-col items-start justify-center rounded-lg border border-dashed border-border bg-card p-5">
                                    <p className="font-heading text-sm font-semibold text-foreground">
                                        Belum ada pesanan simulasi
                                    </p>
                                    <p className="mt-1.5 text-sm leading-6 text-muted-foreground">
                                        Proses pesanan di tab Keranjang untuk
                                        melihat struk thermal dan uji alur
                                        dapur.
                                    </p>
                                    <Button
                                        type="button"
                                        variant="outline"
                                        onClick={() => setActiveTab('cart')}
                                        className="mt-4 h-11 font-medium"
                                    >
                                        Buka Tab Keranjang
                                    </Button>
                                </div>
                            ) : (
                                <>
                                    {statusNotice && (
                                        <div
                                            role="status"
                                            className="flex items-start gap-2 rounded-md border border-border bg-card p-3 text-xs leading-5 text-foreground"
                                        >
                                            <Check
                                                className="mt-0.5 size-4 shrink-0 text-emerald-700 dark:text-emerald-400"
                                                aria-hidden="true"
                                            />
                                            <span>{statusNotice}</span>
                                        </div>
                                    )}

                                    <div className="rounded-lg border border-zinc-300 bg-white p-4 font-mono text-xs text-zinc-900 tabular-nums dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-100">
                                        <div className="border-b-2 border-double border-zinc-400 pb-2.5 text-center dark:border-zinc-600">
                                            <p
                                                translate="no"
                                                className="text-sm font-bold tracking-tight"
                                            >
                                                {appName}
                                            </p>
                                            <p className="mt-0.5 text-[11px] text-zinc-600 dark:text-zinc-300">
                                                SIMULASI STRUK THERMAL
                                            </p>
                                        </div>

                                        <div className="space-y-1 border-b border-dashed border-zinc-400 py-2.5 dark:border-zinc-600">
                                            <div className="flex justify-between gap-2">
                                                <span className="text-zinc-600 dark:text-zinc-300">
                                                    No
                                                </span>
                                                <span>
                                                    #{activeOrder.orderCode}
                                                </span>
                                            </div>
                                            <div className="flex justify-between gap-2">
                                                <span className="text-zinc-600 dark:text-zinc-300">
                                                    Meja
                                                </span>
                                                <span>
                                                    0{activeOrder.tableNumber}
                                                </span>
                                            </div>
                                            <div className="flex justify-between gap-2">
                                                <span className="text-zinc-600 dark:text-zinc-300">
                                                    Waktu
                                                </span>
                                                <span>
                                                    {new Date(
                                                        activeOrder.createdAt,
                                                    ).toLocaleTimeString(
                                                        'id-ID',
                                                        {
                                                            hour: '2-digit',
                                                            minute: '2-digit',
                                                        },
                                                    )}
                                                </span>
                                            </div>
                                        </div>

                                        <div className="space-y-1.5 border-b border-dashed border-zinc-400 py-2.5 dark:border-zinc-600">
                                            {activeOrder.items.map((line) => (
                                                <div key={line.itemId}>
                                                    <p className="font-semibold">
                                                        {line.name}
                                                    </p>
                                                    <div className="flex justify-between gap-2 text-zinc-600 dark:text-zinc-300">
                                                        <span>
                                                            {line.quantity} x{' '}
                                                            {formatCurrency(
                                                                line.price,
                                                            )}
                                                        </span>
                                                        <span className="text-zinc-900 dark:text-zinc-100">
                                                            {formatCurrency(
                                                                line.total,
                                                            )}
                                                        </span>
                                                    </div>
                                                </div>
                                            ))}
                                        </div>

                                        <div className="space-y-1 border-b border-dashed border-zinc-400 py-2.5 dark:border-zinc-600">
                                            <div className="flex justify-between gap-2">
                                                <span className="text-zinc-600 dark:text-zinc-300">
                                                    Subtotal
                                                </span>
                                                <span>
                                                    {formatCurrency(
                                                        activeOrder.subtotal,
                                                    )}
                                                </span>
                                            </div>
                                            <div className="flex justify-between gap-2">
                                                <span className="text-zinc-600 dark:text-zinc-300">
                                                    PPN (10%)
                                                </span>
                                                <span>
                                                    {formatCurrency(
                                                        activeOrder.tax,
                                                    )}
                                                </span>
                                            </div>
                                            <div className="flex justify-between gap-2 border-t border-zinc-300 pt-1.5 text-sm font-bold dark:border-zinc-700">
                                                <span>TOTAL</span>
                                                <span>
                                                    {formatCurrency(
                                                        activeOrder.grandTotal,
                                                    )}
                                                </span>
                                            </div>
                                        </div>

                                        <div className="space-y-1 pt-2.5">
                                            <div className="flex justify-between gap-2">
                                                <span className="text-zinc-600 dark:text-zinc-300">
                                                    Metode
                                                </span>
                                                <span className="uppercase">
                                                    {activeOrder.paymentMethod ===
                                                    'cash'
                                                        ? 'Tunai'
                                                        : 'QRIS / Transfer'}
                                                </span>
                                            </div>
                                            {activeOrder.paymentMethod ===
                                                'cash' && (
                                                <>
                                                    <div className="flex justify-between gap-2">
                                                        <span className="text-zinc-600 dark:text-zinc-300">
                                                            Diterima
                                                        </span>
                                                        <span>
                                                            {formatCurrency(
                                                                activeOrder.paymentAmount,
                                                            )}
                                                        </span>
                                                    </div>
                                                    <div className="flex justify-between gap-2">
                                                        <span className="text-zinc-600 dark:text-zinc-300">
                                                            Kembalian
                                                        </span>
                                                        <span>
                                                            {formatCurrency(
                                                                activeOrder.changeAmount,
                                                            )}
                                                        </span>
                                                    </div>
                                                </>
                                            )}
                                        </div>
                                    </div>

                                    <div className="space-y-3 rounded-lg border border-border bg-card p-4">
                                        <div className="flex items-center justify-between gap-2">
                                            <span className="text-xs font-medium text-foreground">
                                                Status Antrean Dapur
                                            </span>
                                            <Badge
                                                className={`font-mono text-xs ${getOrderStatusBadgeClass(activeOrder.status)}`}
                                            >
                                                {
                                                    STATUS_LABELS[
                                                        activeOrder.status
                                                    ]
                                                }
                                            </Badge>
                                        </div>

                                        {activeOrder.status === 'cancel' ? (
                                            <p className="text-xs leading-5 text-muted-foreground">
                                                Pesanan dibatalkan sebelum
                                                dibayar. Jumlah stok pada
                                                katalog sebelah kiri sudah
                                                dikembalikan otomatis.
                                            </p>
                                        ) : (
                                            <ol className="grid grid-cols-2 gap-1.5 sm:grid-cols-4">
                                                {WORKFLOW_STEPS.map(
                                                    (step, index) => {
                                                        const isDone =
                                                            activeStepIndex >=
                                                            index;

                                                        return (
                                                            <li
                                                                key={
                                                                    step.status
                                                                }
                                                                className={`rounded border px-2 py-1.5 text-center font-mono text-[11px] font-medium ${
                                                                    isDone
                                                                        ? 'border-zinc-900 bg-zinc-900 text-zinc-50 dark:border-zinc-100 dark:bg-zinc-100 dark:text-zinc-950'
                                                                        : 'border-border bg-background text-muted-foreground'
                                                                }`}
                                                            >
                                                                {step.label}
                                                            </li>
                                                        );
                                                    },
                                                )}
                                            </ol>
                                        )}

                                        <div className="flex flex-col gap-2 pt-1">
                                            {activeOrder.status ===
                                                'pending' && (
                                                <>
                                                    <Button
                                                        type="button"
                                                        onClick={() =>
                                                            handleAdvanceOrder(
                                                                'settlement',
                                                            )
                                                        }
                                                        className="h-11 w-full bg-emerald-700 font-semibold text-white hover:bg-emerald-800 dark:bg-emerald-700 dark:text-white dark:hover:bg-emerald-600"
                                                    >
                                                        Konfirmasi Webhook Lunas
                                                    </Button>
                                                    <Button
                                                        type="button"
                                                        variant="outline"
                                                        onClick={() =>
                                                            handleAdvanceOrder(
                                                                'cancel',
                                                            )
                                                        }
                                                        className="h-11 w-full font-medium text-destructive hover:bg-destructive/10 hover:text-destructive dark:text-red-400 dark:hover:text-red-300"
                                                    >
                                                        Batalkan &amp;
                                                        Kembalikan Stok
                                                    </Button>
                                                </>
                                            )}

                                            {activeOrder.status ===
                                                'settlement' && (
                                                <Button
                                                    type="button"
                                                    onClick={() =>
                                                        handleAdvanceOrder(
                                                            'cooked',
                                                        )
                                                    }
                                                    className="h-11 w-full font-semibold"
                                                >
                                                    Tandai Selesai Dimasak
                                                    (Koki)
                                                </Button>
                                            )}

                                            {activeOrder.status ===
                                                'cooked' && (
                                                <Button
                                                    type="button"
                                                    onClick={() =>
                                                        handleAdvanceOrder(
                                                            'served',
                                                        )
                                                    }
                                                    className="h-11 w-full font-semibold"
                                                >
                                                    Tandai Sudah Diantar (Kasir)
                                                </Button>
                                            )}

                                            {(activeOrder.status === 'served' ||
                                                activeOrder.status ===
                                                    'cancel') && (
                                                <Button
                                                    type="button"
                                                    variant="outline"
                                                    onClick={() =>
                                                        setActiveTab('cart')
                                                    }
                                                    className="h-11 w-full font-medium"
                                                >
                                                    Buat Pesanan Simulasi Baru
                                                </Button>
                                            )}
                                        </div>
                                    </div>
                                </>
                            )}
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
}
