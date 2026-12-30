import { usePage } from '@inertiajs/react';
import { forwardRef } from 'react';
import { formatCurrency } from '@/lib/format-utils';
import type { OrderSuccessData, PublicAppSettings } from '@/types';
import './receipt-print.css';

interface ReceiptProps {
    data: OrderSuccessData;
    storeName?: string;
    storeAddress?: string;
    storePhone?: string;
}

const Receipt = forwardRef<HTMLDivElement, ReceiptProps>(
    ({ data, storeName, storeAddress, storePhone }, ref) => {
        const { name, appSettings } = usePage<{
            name?: string;
            appSettings?: PublicAppSettings;
        }>().props;

        const finalStoreName =
            storeName ??
            data.storeName ??
            appSettings?.store.name ??
            name ??
            'POS Store';
        const finalStoreAddress =
            storeAddress ??
            data.storeAddress ??
            appSettings?.store.address ??
            '';
        const finalStorePhone =
            storePhone ?? data.storePhone ?? appSettings?.store.phone ?? '';
        const finalFooter =
            data.receiptFooter ??
            appSettings?.store.receipt_footer ??
            'Thank you for your visit!';
        const showCashier =
            data.showCashier ??
            appSettings?.store.show_cashier_on_receipt ??
            true;
        const showTable =
            data.showTable ?? appSettings?.store.show_table_on_receipt ?? true;
        const taxLabel = data.taxLabel ?? appSettings?.tax.tax_label ?? 'Tax';
        const taxRatePercent = Number(
            (
                (data.taxRate ?? appSettings?.tax.tax_rate_decimal ?? 0.1) * 100
            ).toFixed(2),
        );

        const date = new Date(data.createdAt);
        const formattedDate = date.toLocaleDateString('id-ID', {
            day: '2-digit',
            month: 'short',
            year: 'numeric',
        });
        const formattedTime = date.toLocaleTimeString('id-ID', {
            hour: '2-digit',
            minute: '2-digit',
        });

        return (
            <div ref={ref} className="receipt-container">
                <div className="receipt-header">
                    <h2 className="receipt-store-name">{finalStoreName}</h2>
                    {finalStoreAddress && (
                        <p className="receipt-store-address">
                            {finalStoreAddress}
                        </p>
                    )}
                    {finalStorePhone && (
                        <p className="receipt-store-address">
                            {finalStorePhone}
                        </p>
                    )}
                    <div className="receipt-divider-double" />
                </div>

                <div className="receipt-info text-[10px]">
                    <div className="receipt-row">
                        <span>No</span>
                        <span>#{data.orderCode}</span>
                    </div>
                    <div className="receipt-row">
                        <span>Date</span>
                        <span>
                            {formattedDate} {formattedTime}
                        </span>
                    </div>
                    {showCashier && (
                        <div className="receipt-row">
                            <span>Cashier</span>
                            <span>{data.cashierName}</span>
                        </div>
                    )}
                    <div className="receipt-row">
                        <span>Customer</span>
                        <span>{data.customerName || 'Walk-in'}</span>
                    </div>
                    {showTable && data.tableNumber > 0 && (
                        <div className="receipt-row">
                            <span>Table</span>
                            <span>{data.tableNumber}</span>
                        </div>
                    )}
                </div>

                <div className="receipt-divider-dashed" />

                <div className="receipt-items">
                    {data.items.map((item, idx) => (
                        <div key={idx} className="receipt-item">
                            <div className="receipt-item-name">{item.name}</div>
                            <div className="receipt-item-detail">
                                <span>
                                    {item.quantity} x{' '}
                                    {formatCurrency(item.price)}
                                </span>
                                <span>{formatCurrency(item.total)}</span>
                            </div>
                        </div>
                    ))}
                </div>

                <div className="receipt-divider-dashed" />

                <div className="receipt-totals tabular-nums">
                    <div className="receipt-row">
                        <span>Subtotal</span>
                        <span>{formatCurrency(data.subtotal)}</span>
                    </div>
                    {data.discount > 0 && (
                        <div className="receipt-row">
                            <span>
                                Discount
                                {data.couponCode ? ` (${data.couponCode})` : ''}
                            </span>
                            <span>-{formatCurrency(data.discount)}</span>
                        </div>
                    )}
                    {data.tax > 0 && (
                        <div className="receipt-row">
                            <span>
                                {taxLabel} ({taxRatePercent}%)
                            </span>
                            <span>{formatCurrency(data.tax)}</span>
                        </div>
                    )}
                    <div className="receipt-divider-single" />
                    <div className="receipt-row receipt-grand-total">
                        <span>TOTAL</span>
                        <span>{formatCurrency(data.grandTotal)}</span>
                    </div>
                </div>

                <div className="receipt-divider-dashed" />

                <div className="receipt-payment">
                    <div className="receipt-row">
                        <span>Payment</span>
                        <span className="receipt-uppercase">
                            {data.paymentProvider &&
                            data.paymentProvider !== 'cash'
                                ? data.paymentProvider.replace('_', ' ')
                                : data.paymentMethod}
                        </span>
                    </div>
                    {data.paymentMethod === 'cash' && (
                        <>
                            <div className="receipt-row">
                                <span>Received</span>
                                <span>
                                    {formatCurrency(data.paymentAmount)}
                                </span>
                            </div>
                            <div className="receipt-row">
                                <span>Change</span>
                                <span>{formatCurrency(data.changeAmount)}</span>
                            </div>
                        </>
                    )}
                </div>

                {data.note && (
                    <>
                        <div className="receipt-divider-dashed" />
                        <div className="receipt-note">
                            <span className="receipt-note-label">Note:</span>
                            <p>{data.note}</p>
                        </div>
                    </>
                )}

                <div className="receipt-divider-double" />
                <div className="receipt-footer">
                    {finalFooter && <p>{finalFooter}</p>}
                    <p className="receipt-powered">
                        Powered by {finalStoreName}
                    </p>
                </div>
            </div>
        );
    },
);

Receipt.displayName = 'Receipt';
export default Receipt;
