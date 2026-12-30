import { useCallback, useSyncExternalStore } from 'react';
import { toast } from 'sonner';
import type { CartItem } from '@/hooks/use-cart';
import type { Item } from '@/types';

export const MAX_PUBLIC_ITEM_QUANTITY = 99;
const MAX_DISTINCT_ITEMS = 100;

const emptyCart: CartItem[] = [];
const carts = new Map<string, CartItem[]>();
const listeners = new Set<() => void>();

function subscribe(onChange: () => void) {
    listeners.add(onChange);

    return () => {
        listeners.delete(onChange);
    };
}

function readCart(key: string): CartItem[] {
    const cached = carts.get(key);

    if (cached) {
        return cached;
    }

    try {
        const saved: unknown = JSON.parse(sessionStorage.getItem(key) ?? '[]');

        if (Array.isArray(saved)) {
            const items = saved.filter((item): item is CartItem => {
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
            });
            const uniqueItems = Array.from(
                new Map(items.map((item) => [item.id, item])).values(),
            ).slice(0, MAX_DISTINCT_ITEMS);
            carts.set(key, uniqueItems);

            return uniqueItems;
        }
    } catch {
        // The cart still works in memory if browser storage is blocked.
    }

    return emptyCart;
}

function writeCart(key: string, cart: CartItem[]) {
    carts.set(key, cart);

    try {
        if (cart.length === 0) {
            sessionStorage.removeItem(key);
        } else {
            sessionStorage.setItem(key, JSON.stringify(cart));
        }
    } catch {
        // A blocked or full storage area does not prevent ordering.
    }

    listeners.forEach((notify) => notify());
}

function getServerSnapshot() {
    return emptyCart;
}

export function usePublicCart(taxRateDecimal: number, token?: string | null) {
    const key = token
        ? `pos.online-ordering.table.${token}.cart`
        : 'pos.online-ordering.storefront.cart';
    const getSnapshot = useCallback(() => readCart(key), [key]);
    const cart = useSyncExternalStore(
        subscribe,
        getSnapshot,
        getServerSnapshot,
    );

    const addToCart = (product: Item) => {
        const items = readCart(key);
        const current = items.find((item) => item.id === product.id);
        const quantity = (current?.quantity ?? 0) + 1;
        const limit = Math.min(product.stock, MAX_PUBLIC_ITEM_QUANTITY);

        if (!current && items.length >= MAX_DISTINCT_ITEMS) {
            toast.warning(
                `You can order up to ${MAX_DISTINCT_ITEMS} different items at once.`,
            );

            return;
        }

        if (quantity > limit) {
            toast.warning(
                limit <= 0
                    ? `${product.name} is sold out.`
                    : `You can order up to ${limit} of ${product.name}.`,
            );

            return;
        }

        const updated = { ...product, quantity };
        writeCart(
            key,
            current
                ? items.map((item) => (item.id === product.id ? updated : item))
                : [...items, updated],
        );
    };

    const decrementItem = (id: number) => {
        writeCart(
            key,
            readCart(key)
                .map((item) =>
                    item.id === id
                        ? { ...item, quantity: item.quantity - 1 }
                        : item,
                )
                .filter((item) => item.quantity > 0),
        );
    };

    const removeItem = (id: number) => {
        writeCart(
            key,
            readCart(key).filter((item) => item.id !== id),
        );
    };

    const resetCart = useCallback(() => writeCart(key, emptyCart), [key]);
    const subtotal = cart.reduce(
        (total, item) => total + Number(item.price) * item.quantity,
        0,
    );
    const tax = subtotal * taxRateDecimal;
    const cartCount = cart.reduce((count, item) => count + item.quantity, 0);
    const cartMap = new Map(cart.map(({ id, quantity }) => [id, quantity]));
    const params = new URLSearchParams();

    if (token) {
        params.set('table', token);
    }

    cart.forEach(({ id }) => params.append('items[]', String(id)));
    const query = params.toString();

    return {
        cart,
        addToCart,
        decrementItem,
        removeItem,
        resetCart,
        subtotal,
        tax,
        grandTotal: subtotal + tax,
        cartCount,
        cartMap,
        checkoutUrl: query ? `/checkout?${query}` : '/checkout',
    };
}
