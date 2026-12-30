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
import { formatCurrency } from '@/lib/format-utils';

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

function getStockPillClass(stock: number, minStock: number): string {
    if (stock <= 0) {
        return 'border border-[var(--sq-critical)] bg-[var(--sq-canvas)] text-[var(--sq-critical)]';
    }

    if (stock <= minStock) {
        return 'border border-[var(--sq-control-border)] bg-[var(--sq-canvas)] text-[var(--sq-ink)]';
    }

    return 'border border-[var(--sq-green)] bg-[var(--sq-canvas)] text-[var(--sq-green)]';
}

function getOrderStatusPillClass(status: DemoOrderStatus): string {
    if (status === 'cancel') {
        return 'border border-[var(--sq-critical)] bg-[var(--sq-canvas)] text-[var(--sq-critical)]';
    }

    if (status === 'settlement' || status === 'served') {
        return 'border border-[var(--sq-green)] bg-[var(--sq-canvas)] text-[var(--sq-green)]';
    }

    if (status === 'cooked') {
        return 'border border-[var(--sq-blue)] bg-[var(--sq-canvas)] text-[var(--sq-blue)]';
    }

    return 'border border-[var(--sq-control-border)] bg-[var(--sq-cream)] text-[var(--sq-ink)]';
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
        <div className="sq-card-composite overflow-hidden">
            <div className="flex flex-wrap items-center justify-between gap-3 bg-black px-5 py-4 text-white sm:px-8">
                <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                    <span className="font-public-mono text-xs font-medium tracking-[0.12em] text-white uppercase">
                        Simulasi Kasir Lokal
                    </span>
                    <span className="hidden text-[#b3b3b3] sm:inline">/</span>
                    <span className="text-xs text-[#d4d4d4]">
                        Data contoh di browser, tidak mengubah database toko
                    </span>
                </div>
                <button
                    type="button"
                    onClick={handleResetSimulation}
                    className="sq-btn-outline-on-dark px-4 text-sm"
                >
                    <RotateCcw className="size-3.5" aria-hidden="true" />
                    <span>Reset Simulasi</span>
                </button>
            </div>

            <div className="grid lg:grid-cols-12">
                <div className="min-w-0 p-5 sm:p-8 lg:col-span-7">
                    <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
                        <div>
                            <h2 className="text-xl font-medium tracking-[-0.015em] text-[var(--sq-ink)]">
                                Katalog menu contoh
                            </h2>
                            <p className="mt-1 text-sm text-[var(--sq-ink-muted)]">
                                Klik menu untuk masuk ke keranjang. Jumlah
                                dibatasi sesuai stok tersisa.
                            </p>
                        </div>
                        <span className="shrink-0 font-public-mono text-xs text-[var(--sq-ink-eyebrow)] tabular-nums">
                            PPN 10% otomatis
                        </span>
                    </div>

                    <div
                        role="group"
                        aria-label="Filter kategori menu simulasi"
                        className="mt-5 flex flex-wrap gap-2"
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
                                    className={`inline-flex min-h-11 items-center justify-center rounded-full px-4 text-sm font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--sq-blue)] motion-reduce:transition-none ${
                                        isSelected
                                            ? 'bg-[var(--sq-ink)] text-[var(--sq-canvas)]'
                                            : 'border border-[var(--sq-control-border)] bg-[var(--sq-canvas)] text-[var(--sq-ink)] hover:border-[var(--sq-ink)]'
                                    }`}
                                >
                                    {category}
                                </button>
                            );
                        })}
                    </div>

                    <div className="mt-5 grid gap-4 sm:grid-cols-2">
                        {filteredMenu.map((item) => {
                            const inCartQty = cartMap.get(item.id) ?? 0;
                            const isOutOfStock = item.stock <= 0;
                            const reachedStockLimit = inCartQty >= item.stock;

                            return (
                                <article
                                    key={item.id}
                                    className={`flex flex-col justify-between gap-4 rounded-[20px] border p-5 transition-colors motion-reduce:transition-none ${
                                        isOutOfStock
                                            ? 'border-[var(--sq-hairline)] bg-[var(--sq-surface-subtle)]'
                                            : inCartQty > 0
                                              ? 'border-[var(--sq-ink)] bg-[var(--sq-cream)]'
                                              : 'border-transparent bg-[var(--sq-cream)] hover:border-[var(--sq-hairline)]'
                                    }`}
                                >
                                    <div className="min-w-0">
                                        <div className="flex items-start justify-between gap-2">
                                            <span className="text-xs font-medium text-[var(--sq-ink-muted)]">
                                                {item.category}
                                            </span>
                                            <span
                                                className={`inline-flex shrink-0 items-center rounded-full px-2.5 py-0.5 font-public-mono text-[11px] font-medium tabular-nums ${getStockPillClass(item.stock, item.minStock)}`}
                                            >
                                                {getStockLabel(
                                                    item.stock,
                                                    item.minStock,
                                                )}
                                            </span>
                                        </div>
                                        <h3 className="mt-3 text-base font-medium text-[var(--sq-ink)]">
                                            {item.name}
                                        </h3>
                                        <p className="mt-1 font-public-mono text-sm font-medium text-[var(--sq-ink)] tabular-nums">
                                            {formatCurrency(item.price)}
                                        </p>
                                    </div>

                                    {isOutOfStock ? (
                                        <button
                                            type="button"
                                            disabled
                                            className="sq-btn-outline w-full text-sm"
                                        >
                                            Stok Habis
                                        </button>
                                    ) : inCartQty > 0 ? (
                                        <div className="flex items-center justify-between gap-2">
                                            <button
                                                type="button"
                                                onClick={() =>
                                                    decrementCart(item.id)
                                                }
                                                aria-label={`Kurangi ${item.name}`}
                                                className="inline-flex size-11 shrink-0 items-center justify-center rounded-full border border-[var(--sq-control-border)] bg-[var(--sq-canvas)] text-[var(--sq-ink)] transition-colors hover:border-[var(--sq-ink)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--sq-blue)] motion-reduce:transition-none"
                                            >
                                                <Minus
                                                    className="size-4"
                                                    aria-hidden="true"
                                                />
                                            </button>
                                            <span className="font-public-mono text-sm font-medium text-[var(--sq-ink)] tabular-nums">
                                                {inCartQty} di keranjang
                                            </span>
                                            <button
                                                type="button"
                                                disabled={reachedStockLimit}
                                                onClick={() =>
                                                    addToCart(item.id)
                                                }
                                                aria-label={`Tambah ${item.name}`}
                                                className="inline-flex size-11 shrink-0 items-center justify-center rounded-full border border-[var(--sq-control-border)] bg-[var(--sq-canvas)] text-[var(--sq-ink)] transition-colors hover:border-[var(--sq-ink)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--sq-blue)] disabled:pointer-events-none disabled:opacity-45 motion-reduce:transition-none"
                                            >
                                                <Plus
                                                    className="size-4"
                                                    aria-hidden="true"
                                                />
                                            </button>
                                        </div>
                                    ) : (
                                        <button
                                            type="button"
                                            onClick={() => addToCart(item.id)}
                                            className="sq-btn-secondary w-full text-sm"
                                        >
                                            <Plus
                                                className="size-4"
                                                aria-hidden="true"
                                            />
                                            <span>Tambah ke Keranjang</span>
                                        </button>
                                    )}
                                </article>
                            );
                        })}
                    </div>
                </div>

                <div className="flex min-w-0 flex-col border-t border-[var(--sq-hairline)] bg-[var(--sq-cream)] lg:col-span-5 lg:border-t-0 lg:border-l">
                    <div
                        role="tablist"
                        aria-label="Panel transaksi simulasi"
                        className="flex gap-2 border-b border-[var(--sq-hairline)] bg-[var(--sq-canvas)] p-3 sm:px-6"
                    >
                        <button
                            id="demo-tab-cart"
                            type="button"
                            role="tab"
                            aria-selected={activeTab === 'cart'}
                            aria-controls="demo-panel-cart"
                            onClick={() => setActiveTab('cart')}
                            className={`inline-flex min-h-11 flex-1 items-center justify-center gap-2 rounded-full px-3 text-sm font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--sq-blue)] motion-reduce:transition-none ${
                                activeTab === 'cart'
                                    ? 'bg-[var(--sq-ink)] text-[var(--sq-canvas)]'
                                    : 'border border-[var(--sq-control-border)] bg-[var(--sq-canvas)] text-[var(--sq-ink)] hover:border-[var(--sq-ink)]'
                            }`}
                        >
                            <ShoppingBag
                                className="size-4 shrink-0"
                                aria-hidden="true"
                            />
                            <span>Keranjang</span>
                            <span className="font-public-mono text-xs tabular-nums">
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
                            className={`inline-flex min-h-11 flex-1 items-center justify-center gap-2 rounded-full px-3 text-sm font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--sq-blue)] motion-reduce:transition-none ${
                                activeTab === 'receipt'
                                    ? 'bg-[var(--sq-ink)] text-[var(--sq-canvas)]'
                                    : 'border border-[var(--sq-control-border)] bg-[var(--sq-canvas)] text-[var(--sq-ink)] hover:border-[var(--sq-ink)]'
                            }`}
                        >
                            <ReceiptText
                                className="size-4 shrink-0"
                                aria-hidden="true"
                            />
                            <span>Struk</span>
                            {activeOrder && (
                                <span
                                    className="size-2 shrink-0 rounded-full bg-[var(--sq-green)]"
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
                            className="flex flex-1 flex-col gap-5 p-5 sm:p-6"
                        >
                            {cartDetails.length === 0 ? (
                                <div className="flex flex-1 flex-col items-start justify-center rounded-[20px] border border-dashed border-[var(--sq-control-border)] bg-[var(--sq-canvas)] p-6">
                                    <p className="text-base font-medium text-[var(--sq-ink)]">
                                        Keranjang masih kosong
                                    </p>
                                    <p className="mt-1.5 text-sm leading-6 text-[var(--sq-ink-muted)]">
                                        Pilih menu di sebelah kiri untuk
                                        menghitung PPN 10% dan melihat struk
                                        contoh.
                                    </p>
                                    <button
                                        type="button"
                                        onClick={fillSampleOrder}
                                        className="sq-btn-secondary mt-5 text-sm"
                                    >
                                        Isi 2 Menu Contoh
                                    </button>
                                </div>
                            ) : (
                                <>
                                    <ul className="divide-y divide-[var(--sq-hairline)] rounded-[20px] border border-[var(--sq-hairline)] bg-[var(--sq-canvas)]">
                                        {cartDetails.map((row) => (
                                            <li
                                                key={row.item.id}
                                                className="flex flex-col gap-2.5 p-4 sm:flex-row sm:items-center sm:justify-between"
                                            >
                                                <div className="min-w-0">
                                                    <p className="truncate text-sm font-medium text-[var(--sq-ink)]">
                                                        {row.item.name}
                                                    </p>
                                                    <p className="font-public-mono text-xs text-[var(--sq-ink-muted)] tabular-nums">
                                                        {row.quantity} x{' '}
                                                        {formatCurrency(
                                                            row.item.price,
                                                        )}
                                                    </p>
                                                </div>
                                                <div className="flex items-center justify-between gap-2 sm:justify-end">
                                                    <span className="font-public-mono text-sm font-medium text-[var(--sq-ink)] tabular-nums">
                                                        {formatCurrency(
                                                            row.lineTotal,
                                                        )}
                                                    </span>
                                                    <button
                                                        type="button"
                                                        onClick={() =>
                                                            removeFromCart(
                                                                row.item.id,
                                                            )
                                                        }
                                                        aria-label={`Hapus ${row.item.name} dari keranjang`}
                                                        className="inline-flex size-11 shrink-0 items-center justify-center rounded-full text-[var(--sq-ink-muted)] transition-colors hover:bg-[var(--sq-cream)] hover:text-[var(--sq-critical)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--sq-blue)] motion-reduce:transition-none"
                                                    >
                                                        <Trash2
                                                            className="size-4"
                                                            aria-hidden="true"
                                                        />
                                                    </button>
                                                </div>
                                            </li>
                                        ))}
                                    </ul>

                                    <div className="space-y-2 rounded-[20px] border border-[var(--sq-hairline)] bg-[var(--sq-canvas)] p-4 font-public-mono text-sm tabular-nums">
                                        <div className="flex items-center justify-between text-[var(--sq-ink-muted)]">
                                            <span>Subtotal</span>
                                            <span>
                                                {formatCurrency(subtotal)}
                                            </span>
                                        </div>
                                        <div className="flex items-center justify-between text-[var(--sq-ink-muted)]">
                                            <span>PPN (10%)</span>
                                            <span>{formatCurrency(tax)}</span>
                                        </div>
                                        <div className="flex items-center justify-between border-t border-[var(--sq-hairline)] pt-2.5 text-base font-medium text-[var(--sq-ink)]">
                                            <span>Total Bayar</span>
                                            <span>
                                                {formatCurrency(grandTotal)}
                                            </span>
                                        </div>
                                    </div>

                                    <div>
                                        <p className="mb-2 text-xs font-medium text-[var(--sq-ink)]">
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
                                                className={`min-h-11 rounded-full px-3 text-sm font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--sq-blue)] motion-reduce:transition-none ${
                                                    paymentMethod === 'cash'
                                                        ? 'bg-[var(--sq-ink)] text-[var(--sq-canvas)]'
                                                        : 'border border-[var(--sq-control-border)] bg-[var(--sq-canvas)] text-[var(--sq-ink)] hover:border-[var(--sq-ink)]'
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
                                                className={`min-h-11 rounded-full px-3 text-sm font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--sq-blue)] motion-reduce:transition-none ${
                                                    paymentMethod === 'transfer'
                                                        ? 'bg-[var(--sq-ink)] text-[var(--sq-canvas)]'
                                                        : 'border border-[var(--sq-control-border)] bg-[var(--sq-canvas)] text-[var(--sq-ink)] hover:border-[var(--sq-ink)]'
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
                                                className="block text-xs font-medium text-[var(--sq-ink)]"
                                            >
                                                Nominal Tunai Diterima
                                            </label>
                                            <input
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
                                                className="sq-input w-full font-public-mono tabular-nums"
                                            />
                                            <div className="flex flex-wrap gap-2">
                                                <button
                                                    type="button"
                                                    onClick={() => {
                                                        setCashInput(
                                                            String(grandTotal),
                                                        );
                                                        setCashError(null);
                                                    }}
                                                    className="sq-btn-outline px-3.5 text-xs"
                                                >
                                                    Uang Pas
                                                </button>
                                                <button
                                                    type="button"
                                                    onClick={() => {
                                                        setCashInput('50000');
                                                        setCashError(null);
                                                    }}
                                                    className="sq-btn-outline px-3.5 font-public-mono text-xs tabular-nums"
                                                >
                                                    Rp 50.000
                                                </button>
                                                <button
                                                    type="button"
                                                    onClick={() => {
                                                        setCashInput('100000');
                                                        setCashError(null);
                                                    }}
                                                    className="sq-btn-outline px-3.5 font-public-mono text-xs tabular-nums"
                                                >
                                                    Rp 100.000
                                                </button>
                                            </div>

                                            {(isCashInsufficient ||
                                                cashError) && (
                                                <div
                                                    role="alert"
                                                    className="flex items-start gap-2 rounded-[16px] border border-[var(--sq-critical)] bg-[var(--sq-canvas)] p-3 text-xs text-[var(--sq-critical)]"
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
                                                    <div className="flex items-center justify-between rounded-[16px] border border-[var(--sq-green)] bg-[var(--sq-canvas)] px-4 py-3 text-xs text-[var(--sq-green)]">
                                                        <span>Kembalian</span>
                                                        <span className="font-public-mono font-medium tabular-nums">
                                                            {formatCurrency(
                                                                changeAmount,
                                                            )}
                                                        </span>
                                                    </div>
                                                )}
                                        </div>
                                    ) : (
                                        <p className="rounded-[16px] border border-[var(--sq-hairline)] bg-[var(--sq-canvas)] p-4 text-xs leading-5 text-[var(--sq-ink-muted)]">
                                            Pesanan dibuat dengan status Pending
                                            sampai simulasi webhook Midtrans
                                            dikonfirmasi atau dibatalkan.
                                        </p>
                                    )}

                                    <button
                                        type="button"
                                        disabled={isProcessing}
                                        aria-busy={isProcessing}
                                        onClick={handleProcessOrder}
                                        className="sq-btn-primary mt-auto w-full"
                                    >
                                        {isProcessing
                                            ? 'Memproses pesanan…'
                                            : 'Proses Pesanan Simulasi'}
                                    </button>
                                </>
                            )}
                        </div>
                    ) : (
                        <div
                            id="demo-panel-receipt"
                            role="tabpanel"
                            aria-labelledby="demo-tab-receipt"
                            className="flex flex-1 flex-col gap-4 p-5 sm:p-6"
                        >
                            {!activeOrder ? (
                                <div className="flex flex-1 flex-col items-start justify-center rounded-[20px] border border-dashed border-[var(--sq-control-border)] bg-[var(--sq-canvas)] p-6">
                                    <p className="text-base font-medium text-[var(--sq-ink)]">
                                        Belum ada pesanan simulasi
                                    </p>
                                    <p className="mt-1.5 text-sm leading-6 text-[var(--sq-ink-muted)]">
                                        Proses pesanan di tab Keranjang untuk
                                        melihat struk thermal dan menguji alur
                                        dapur.
                                    </p>
                                    <button
                                        type="button"
                                        onClick={() => setActiveTab('cart')}
                                        className="sq-btn-secondary mt-5 text-sm"
                                    >
                                        Buka Tab Keranjang
                                    </button>
                                </div>
                            ) : (
                                <>
                                    {statusNotice && (
                                        <div
                                            role="status"
                                            className="flex items-start gap-2 rounded-[16px] border border-[var(--sq-hairline)] bg-[var(--sq-canvas)] p-3.5 text-xs leading-5 text-[var(--sq-ink)]"
                                        >
                                            <Check
                                                className="mt-0.5 size-4 shrink-0 text-[var(--sq-green)]"
                                                aria-hidden="true"
                                            />
                                            <span>{statusNotice}</span>
                                        </div>
                                    )}

                                    <div className="rounded-[20px] border border-[var(--sq-hairline)] bg-[var(--sq-canvas)] p-5 font-public-mono text-xs text-[var(--sq-ink)] tabular-nums">
                                        <div className="border-b-2 border-double border-[var(--sq-hairline)] pb-3 text-center">
                                            <p
                                                translate="no"
                                                className="text-sm font-semibold tracking-tight"
                                            >
                                                {appName}
                                            </p>
                                            <p className="mt-0.5 text-[11px] text-[var(--sq-ink-muted)]">
                                                SIMULASI STRUK THERMAL
                                            </p>
                                        </div>

                                        <div className="space-y-1 border-b border-dashed border-[var(--sq-hairline)] py-3">
                                            <div className="flex justify-between gap-2">
                                                <span className="text-[var(--sq-ink-muted)]">
                                                    No
                                                </span>
                                                <span>
                                                    #{activeOrder.orderCode}
                                                </span>
                                            </div>
                                            <div className="flex justify-between gap-2">
                                                <span className="text-[var(--sq-ink-muted)]">
                                                    Meja
                                                </span>
                                                <span>
                                                    0{activeOrder.tableNumber}
                                                </span>
                                            </div>
                                            <div className="flex justify-between gap-2">
                                                <span className="text-[var(--sq-ink-muted)]">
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

                                        <div className="space-y-1.5 border-b border-dashed border-[var(--sq-hairline)] py-3">
                                            {activeOrder.items.map((line) => (
                                                <div key={line.itemId}>
                                                    <p className="font-medium">
                                                        {line.name}
                                                    </p>
                                                    <div className="flex justify-between gap-2 text-[var(--sq-ink-muted)]">
                                                        <span>
                                                            {line.quantity} x{' '}
                                                            {formatCurrency(
                                                                line.price,
                                                            )}
                                                        </span>
                                                        <span className="text-[var(--sq-ink)]">
                                                            {formatCurrency(
                                                                line.total,
                                                            )}
                                                        </span>
                                                    </div>
                                                </div>
                                            ))}
                                        </div>

                                        <div className="space-y-1 border-b border-dashed border-[var(--sq-hairline)] py-3">
                                            <div className="flex justify-between gap-2">
                                                <span className="text-[var(--sq-ink-muted)]">
                                                    Subtotal
                                                </span>
                                                <span>
                                                    {formatCurrency(
                                                        activeOrder.subtotal,
                                                    )}
                                                </span>
                                            </div>
                                            <div className="flex justify-between gap-2">
                                                <span className="text-[var(--sq-ink-muted)]">
                                                    PPN (10%)
                                                </span>
                                                <span>
                                                    {formatCurrency(
                                                        activeOrder.tax,
                                                    )}
                                                </span>
                                            </div>
                                            <div className="flex justify-between gap-2 border-t border-[var(--sq-hairline)] pt-2 text-sm font-semibold">
                                                <span>TOTAL</span>
                                                <span>
                                                    {formatCurrency(
                                                        activeOrder.grandTotal,
                                                    )}
                                                </span>
                                            </div>
                                        </div>

                                        <div className="space-y-1 pt-3">
                                            <div className="flex justify-between gap-2">
                                                <span className="text-[var(--sq-ink-muted)]">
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
                                                        <span className="text-[var(--sq-ink-muted)]">
                                                            Diterima
                                                        </span>
                                                        <span>
                                                            {formatCurrency(
                                                                activeOrder.paymentAmount,
                                                            )}
                                                        </span>
                                                    </div>
                                                    <div className="flex justify-between gap-2">
                                                        <span className="text-[var(--sq-ink-muted)]">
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

                                    <div className="space-y-3 rounded-[20px] border border-[var(--sq-hairline)] bg-[var(--sq-canvas)] p-4">
                                        <div className="flex items-center justify-between gap-2">
                                            <span className="text-xs font-medium text-[var(--sq-ink)]">
                                                Status Antrean Dapur
                                            </span>
                                            <span
                                                className={`inline-flex items-center rounded-full px-3 py-0.5 font-public-mono text-xs font-medium ${getOrderStatusPillClass(activeOrder.status)}`}
                                            >
                                                {
                                                    STATUS_LABELS[
                                                        activeOrder.status
                                                    ]
                                                }
                                            </span>
                                        </div>

                                        {activeOrder.status === 'cancel' ? (
                                            <p className="text-xs leading-5 text-[var(--sq-ink-muted)]">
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
                                                                className={`rounded-full px-2 py-1.5 text-center font-public-mono text-[11px] font-medium ${
                                                                    isDone
                                                                        ? 'bg-[var(--sq-ink)] text-[var(--sq-canvas)]'
                                                                        : 'border border-[var(--sq-hairline)] bg-[var(--sq-cream)] text-[var(--sq-ink-muted)]'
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
                                                    <button
                                                        type="button"
                                                        onClick={() =>
                                                            handleAdvanceOrder(
                                                                'settlement',
                                                            )
                                                        }
                                                        className="sq-btn-primary w-full"
                                                    >
                                                        Konfirmasi Webhook Lunas
                                                    </button>
                                                    <button
                                                        type="button"
                                                        onClick={() =>
                                                            handleAdvanceOrder(
                                                                'cancel',
                                                            )
                                                        }
                                                        className="inline-flex min-h-11 w-full items-center justify-center rounded-full border border-[var(--sq-critical)] bg-[var(--sq-canvas)] px-5 text-sm font-medium text-[var(--sq-critical)] transition-colors hover:bg-[var(--sq-cream)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--sq-blue)] motion-reduce:transition-none"
                                                    >
                                                        Batalkan &amp;
                                                        Kembalikan Stok
                                                    </button>
                                                </>
                                            )}

                                            {activeOrder.status ===
                                                'settlement' && (
                                                <button
                                                    type="button"
                                                    onClick={() =>
                                                        handleAdvanceOrder(
                                                            'cooked',
                                                        )
                                                    }
                                                    className="sq-btn-primary w-full"
                                                >
                                                    Tandai Selesai Dimasak
                                                    (Koki)
                                                </button>
                                            )}

                                            {activeOrder.status ===
                                                'cooked' && (
                                                <button
                                                    type="button"
                                                    onClick={() =>
                                                        handleAdvanceOrder(
                                                            'served',
                                                        )
                                                    }
                                                    className="sq-btn-primary w-full"
                                                >
                                                    Tandai Sudah Diantar (Kasir)
                                                </button>
                                            )}

                                            {(activeOrder.status === 'served' ||
                                                activeOrder.status ===
                                                    'cancel') && (
                                                <button
                                                    type="button"
                                                    onClick={() =>
                                                        setActiveTab('cart')
                                                    }
                                                    className="sq-btn-secondary w-full"
                                                >
                                                    Buat Pesanan Simulasi Baru
                                                </button>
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
