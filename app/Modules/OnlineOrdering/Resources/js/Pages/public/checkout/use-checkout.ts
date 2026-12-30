import { useForm } from '@inertiajs/react';
import type { FormEvent } from 'react';
import type { CartItem } from '@/hooks/use-cart';

export type CheckoutFields = {
    orderType: 'takeaway' | 'dine_in';
    tableNumber: string;
    customerName: string;
    customerEmail: string | null;
    note: string;
    storePin: string;
    paymentMethod: 'transfer' | 'cash';
};

export function useCheckout(
    token: string | null,
    cart: CartItem[],
    online: boolean,
    resetCart: () => void,
) {
    const form = useForm<CheckoutFields>({
        customerName: '',
        customerEmail: null,
        tableNumber: '',
        note: '',
        storePin: '',
        orderType: 'takeaway',
        paymentMethod: online ? 'transfer' : 'cash',
    });

    function submit(
        event: FormEvent<HTMLFormElement>,
        customerEmail: string | null,
        couponCode: string | null = null,
    ) {
        event.preventDefault();

        if (form.processing || !cart.length) {
            return;
        }

        form.transform((data) => ({
            customerName: data.customerName.trim(),
            customerEmail,
            note: data.note.trim() || null,
            couponCode,
            storePin: data.storePin || undefined,
            paymentMethod: data.paymentMethod,
            ...(!token && {
                orderType: data.orderType,
                tableNumber:
                    data.orderType === 'dine_in'
                        ? Number(data.tableNumber)
                        : null,
            }),
            cart: cart.map(({ id, quantity }) => ({ id, quantity })),
        }));
        form.post(
            token ? '/order/' + encodeURIComponent(token) : '/menu/order',
            {
                preserveScroll: 'errors',
                replace: true,
                onSuccess: (page) => {
                    if (
                        page.component === 'OnlineOrdering::public/orders/Show'
                    ) {
                        resetCart();
                    }
                },
            },
        );
    }

    return {
        data: form.data,
        setData: form.setData,
        processing: form.processing,
        errors: form.errors,
        setEmail: (email: string | null) => {
            form.setData('customerEmail', email);
            form.clearErrors('customerEmail');
        },
        submit,
    };
}
