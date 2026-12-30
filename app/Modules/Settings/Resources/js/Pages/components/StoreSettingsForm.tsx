import { useForm } from '@inertiajs/react';
import { Loader2, Save } from 'lucide-react';
import type { FormEvent } from 'react';
import InputError from '@/components/input-error';
import { Button } from '@/components/ui/button';
import {
    Card,
    CardContent,
    CardDescription,
    CardFooter,
    CardHeader,
    CardTitle,
} from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Textarea } from '@/components/ui/textarea';
import type { StoreSettings } from '@/types';

interface StoreSettingsFormProps {
    initialSettings: StoreSettings;
}

export default function StoreSettingsForm({
    initialSettings,
}: StoreSettingsFormProps) {
    const { data, setData, put, processing, errors } = useForm<StoreSettings>({
        name: initialSettings.name,
        address: initialSettings.address,
        phone: initialSettings.phone,
        receipt_footer: initialSettings.receipt_footer,
        show_cashier_on_receipt: initialSettings.show_cashier_on_receipt,
        show_table_on_receipt: initialSettings.show_table_on_receipt,
    });

    const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();

        put('/app-settings/store', {
            preserveScroll: true,
        });
    };

    return (
        <div className="grid gap-6 xl:grid-cols-12">
            <form
                onSubmit={handleSubmit}
                className="min-w-0 xl:col-span-8"
            >
                <Card className="surface-ring border border-border bg-card">
                    <CardHeader>
                        <CardTitle>Store &amp; Receipt Identity</CardTitle>
                        <CardDescription>
                            These details appear in the sidebar, page titles,
                            and printed thermal receipts.
                        </CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-5">
                        <div className="space-y-2">
                            <Label htmlFor="store-name" required>
                                Store Name
                            </Label>
                            <Input
                                id="store-name"
                                value={data.name}
                                onChange={(e) =>
                                    setData('name', e.target.value)
                                }
                                placeholder="e.g. Kopi Nusantara"
                                className="h-11 text-base md:text-sm"
                                required
                            />
                            <InputError message={errors.name} />
                        </div>

                        <div className="grid gap-4 sm:grid-cols-2">
                            <div className="space-y-2">
                                <Label htmlFor="store-phone">
                                    Phone Number
                                </Label>
                                <Input
                                    id="store-phone"
                                    value={data.phone}
                                    onChange={(e) =>
                                        setData('phone', e.target.value)
                                    }
                                    placeholder="e.g. 0812-3456-7890"
                                    className="h-11 text-base md:text-sm"
                                />
                                <InputError message={errors.phone} />
                            </div>

                            <div className="space-y-2">
                                <Label htmlFor="store-address">
                                    Store Address
                                </Label>
                                <Input
                                    id="store-address"
                                    value={data.address}
                                    onChange={(e) =>
                                        setData('address', e.target.value)
                                    }
                                    placeholder="Street address, city"
                                    className="h-11 text-base md:text-sm"
                                />
                                <InputError message={errors.address} />
                            </div>
                        </div>

                        <div className="space-y-2">
                            <Label htmlFor="receipt-footer">
                                Receipt Footer Message
                            </Label>
                            <Textarea
                                id="receipt-footer"
                                value={data.receipt_footer}
                                onChange={(e) =>
                                    setData('receipt_footer', e.target.value)
                                }
                                placeholder="Thank you for your visit!"
                                className="min-h-24 text-base md:text-sm"
                            />
                            <InputError message={errors.receipt_footer} />
                        </div>

                        <div className="space-y-4 border-t border-border pt-4">
                            <div className="flex items-center justify-between gap-4">
                                <div>
                                    <Label htmlFor="show-cashier">
                                        Show Cashier Name on Receipt
                                    </Label>
                                    <p className="text-xs text-muted-foreground">
                                        Print the operator name who handled the
                                        order.
                                    </p>
                                </div>
                                <Switch
                                    id="show-cashier"
                                    checked={data.show_cashier_on_receipt}
                                    onCheckedChange={(checked) =>
                                        setData(
                                            'show_cashier_on_receipt',
                                            checked,
                                        )
                                    }
                                />
                            </div>

                            <div className="flex items-center justify-between gap-4">
                                <div>
                                    <Label htmlFor="show-table">
                                        Show Table Number on Receipt
                                    </Label>
                                    <p className="text-xs text-muted-foreground">
                                        Display the table number when greater
                                        than zero.
                                    </p>
                                </div>
                                <Switch
                                    id="show-table"
                                    checked={data.show_table_on_receipt}
                                    onCheckedChange={(checked) =>
                                        setData(
                                            'show_table_on_receipt',
                                            checked,
                                        )
                                    }
                                />
                            </div>
                        </div>
                    </CardContent>
                    <CardFooter className="border-t border-border pt-4">
                        <Button
                            type="submit"
                            disabled={processing}
                            className="min-h-11 gap-2"
                        >
                            {processing ? (
                                <Loader2
                                    className="size-4 animate-spin"
                                    aria-hidden="true"
                                />
                            ) : (
                                <Save className="size-4" aria-hidden="true" />
                            )}
                            {processing
                                ? 'Saving Changes…'
                                : 'Save Store Settings'}
                        </Button>
                    </CardFooter>
                </Card>
            </form>

            <div className="min-w-0 xl:col-span-4">
                <Card className="border border-border bg-card">
                    <CardHeader>
                        <CardTitle className="text-base">
                            Receipt Preview
                        </CardTitle>
                        <CardDescription>
                            Approximate thermal header and footer layout.
                        </CardDescription>
                    </CardHeader>
                    <CardContent>
                        <div className="rounded-lg border border-zinc-300 bg-white p-4 font-mono text-xs text-zinc-900 tabular-nums dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-100">
                            <div className="border-b-2 border-double border-zinc-400 pb-2 text-center dark:border-zinc-600">
                                <p className="text-sm font-bold">
                                    {data.name || 'POS Store'}
                                </p>
                                {data.address && (
                                    <p className="mt-0.5 text-[11px] text-zinc-600 dark:text-zinc-300">
                                        {data.address}
                                    </p>
                                )}
                                {data.phone && (
                                    <p className="text-[11px] text-zinc-600 dark:text-zinc-300">
                                        {data.phone}
                                    </p>
                                )}
                            </div>

                            <div className="space-y-1 border-b border-dashed border-zinc-400 py-2 text-[11px] dark:border-zinc-600">
                                <div className="flex justify-between">
                                    <span className="text-zinc-600 dark:text-zinc-300">
                                        No
                                    </span>
                                    <span>#TRX-PREVIEW</span>
                                </div>
                                {data.show_cashier_on_receipt && (
                                    <div className="flex justify-between">
                                        <span className="text-zinc-600 dark:text-zinc-300">
                                            Cashier
                                        </span>
                                        <span>Operator</span>
                                    </div>
                                )}
                                {data.show_table_on_receipt && (
                                    <div className="flex justify-between">
                                        <span className="text-zinc-600 dark:text-zinc-300">
                                            Table
                                        </span>
                                        <span>04</span>
                                    </div>
                                )}
                            </div>

                            <div className="pt-2.5 text-center text-[11px] text-zinc-600 dark:text-zinc-300">
                                {data.receipt_footer && (
                                    <p>{data.receipt_footer}</p>
                                )}
                                <p className="mt-1">
                                    Powered by {data.name || 'POS Store'}
                                </p>
                            </div>
                        </div>
                    </CardContent>
                </Card>
            </div>
        </div>
    );
}
