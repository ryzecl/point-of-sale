import { useCallback, useState } from 'react';
import { toast } from 'sonner';
import type { Item } from '@/types';

export type CartItem = Item & { quantity: number };

export function useCart(taxRateDecimal = 0.1) {
    const [cart, setCart] = useState<CartItem[]>([]);

    const addToCart = useCallback((product: Item) => {
        if (product.stock <= 0) {
            toast.warning(`${product.name} is out of stock.`);

            return;
        }

        setCart((prevCart) => {
            const existingItem = prevCart.find(
                (item) => item.id === product.id,
            );

            if (existingItem) {
                if (existingItem.quantity >= product.stock) {
                    toast.warning(
                        `Only ${product.stock} left in stock for ${product.name}.`,
                    );

                    return prevCart;
                }

                return prevCart.map((item) =>
                    item.id === product.id
                        ? { ...item, quantity: item.quantity + 1 }
                        : item,
                );
            }

            return [...prevCart, { ...product, quantity: 1 }];
        });
    }, []);

    const decrementItem = useCallback((productId: number) => {
        setCart((prevCart) => {
            const existingItem = prevCart.find((item) => item.id === productId);

            if (existingItem?.quantity === 1) {
                return prevCart.filter((item) => item.id !== productId);
            }

            return prevCart.map((item) =>
                item.id === productId
                    ? { ...item, quantity: item.quantity - 1 }
                    : item,
            );
        });
    }, []);

    const resetCart = useCallback(() => {
        setCart([]);
    }, []);

    const subtotal = cart.reduce(
        (sum, item) => sum + Number(item.price) * item.quantity,
        0,
    );
    const tax = subtotal * taxRateDecimal;
    const grandTotal = subtotal + tax;

    return {
        cart,
        addToCart,
        decrementItem,
        resetCart,
        subtotal,
        tax,
        grandTotal,
    };
}
