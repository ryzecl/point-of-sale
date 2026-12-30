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
import type { TaxOrderSettings } from '@/types';

interface TaxOrderSettingsFormProps {
    initialSettings: TaxOrderSettings;
}

export default function TaxOrderSettingsForm({
    initialSettings,
}: TaxOrderSettingsFormProps) {
    const { data, setData, put, processing, errors } = useForm({
        tax_enabled: initialSettings.tax_enabled,
        tax_rate: initialSettings.tax_rate,
        tax_label: initialSettings.tax_label,
        order_prefix: initialSettings.order_prefix,
        require_table_number: initialSettings.require_table_number,
        default_min_stock: initialSettings.default_min_stock,
    });

    const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();

        put('/app-settings/tax-order', {
            preserveScroll: true,
        });
    };

    const previewPrefix =
        data.order_prefix.replace(/[^A-Za-z0-9]/g, '').toUpperCase() || 'TRX';

    return (
        <form onSubmit={handleSubmit} className="max-w-3xl">
            <Card className="surface-ring border border-border bg-card">
                <CardHeader>
                    <CardTitle>Tax &amp; Cashier Rules</CardTitle>
                    <CardDescription>
                        Existing orders keep the tax rate recorded at checkout.
                        Changes apply only to new orders.
                    </CardDescription>
                </CardHeader>
                <CardContent className="space-y-6">
                    <div className="space-y-4 rounded-lg border border-border bg-muted/40 p-4">
                        <div className="flex items-center justify-between gap-4">
                            <div>
                                <Label htmlFor="tax-enabled">
                                    Enable Sales Tax
                                </Label>
                                <p className="text-xs text-zinc-600 dark:text-zinc-300">
                                    Automatically calculate tax on cashier cart
                                    totals and receipts.
                                </p>
                            </div>
                            <Switch
                                id="tax-enabled"
                                checked={data.tax_enabled}
                                onCheckedChange={(checked) =>
                                    setData('tax_enabled', checked)
                                }
                            />
                        </div>

                        <div className="grid gap-4 sm:grid-cols-2">
                            <div className="space-y-2">
                                <Label htmlFor="tax-label" required>
                                    Tax Label
                                </Label>
                                <Input
                                    id="tax-label"
                                    value={data.tax_label}
                                    onChange={(e) =>
                                        setData('tax_label', e.target.value)
                                    }
                                    placeholder="PPN, PB1, VAT"
                                    className="h-11 bg-background text-base md:text-sm"
                                    required
                                />
                                <InputError message={errors.tax_label} />
                            </div>

                            <div className="space-y-2">
                                <Label htmlFor="tax-rate" required>
                                    Tax Rate (%)
                                </Label>
                                <Input
                                    id="tax-rate"
                                    type="number"
                                    min={0}
                                    max={100}
                                    step={0.5}
                                    disabled={!data.tax_enabled}
                                    value={data.tax_rate}
                                    onChange={(e) =>
                                        setData(
                                            'tax_rate',
                                            Number(e.target.value),
                                        )
                                    }
                                    className="h-11 bg-background font-mono text-base tabular-nums md:text-sm"
                                    required
                                />
                                <InputError message={errors.tax_rate} />
                            </div>
                        </div>
                    </div>

                    <div className="grid gap-4 sm:grid-cols-2">
                        <div className="space-y-2">
                            <Label htmlFor="order-prefix" required>
                                Order Code Prefix
                            </Label>
                            <Input
                                id="order-prefix"
                                value={data.order_prefix}
                                onChange={(e) =>
                                    setData(
                                        'order_prefix',
                                        e.target.value.toUpperCase(),
                                    )
                                }
                                maxLength={8}
                                placeholder="TRX"
                                className="h-11 font-mono text-base uppercase md:text-sm"
                                required
                            />
                            <p className="font-mono text-xs text-muted-foreground tabular-nums">
                                Example: {previewPrefix}-20261230-AB12CD
                            </p>
                            <InputError message={errors.order_prefix} />
                        </div>

                        <div className="space-y-2">
                            <Label htmlFor="default-min-stock" required>
                                Default Low-Stock Alert Threshold
                            </Label>
                            <Input
                                id="default-min-stock"
                                type="number"
                                min={0}
                                max={10000}
                                value={data.default_min_stock}
                                onChange={(e) =>
                                    setData(
                                        'default_min_stock',
                                        Number(e.target.value),
                                    )
                                }
                                className="h-11 font-mono text-base tabular-nums md:text-sm"
                                required
                            />
                            <p className="text-xs text-muted-foreground">
                                Pre-filled when adding a new menu item.
                            </p>
                            <InputError message={errors.default_min_stock} />
                        </div>
                    </div>

                    <div className="flex items-center justify-between gap-4 border-t border-border pt-4">
                        <div>
                            <Label htmlFor="require-table">
                                Require Table Number at Checkout
                            </Label>
                            <p className="text-xs text-muted-foreground">
                                Turn off for takeaway or retail counters without
                                dine-in tables.
                            </p>
                        </div>
                        <Switch
                            id="require-table"
                            checked={data.require_table_number}
                            onCheckedChange={(checked) =>
                                setData('require_table_number', checked)
                            }
                        />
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
                        {processing ? 'Saving Rules…' : 'Save Tax & Cashier Rules'}
                    </Button>
                </CardFooter>
            </Card>
        </form>
    );
}
