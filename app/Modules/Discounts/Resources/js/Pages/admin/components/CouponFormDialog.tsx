import { useForm } from '@inertiajs/react';
import { Loader2 } from 'lucide-react';
import type { FormEvent } from 'react';
import InputError from '@/components/input-error';
import { Button } from '@/components/ui/button';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@/components/ui/select';
import { Switch } from '@/components/ui/switch';
import { Textarea } from '@/components/ui/textarea';
import type { CouponChannel, CouponRecord, CouponType } from '../types';

interface CouponFormDialogProps {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    coupon: CouponRecord | null;
}

function CouponFormBody({
    coupon,
    onClose,
}: {
    coupon: CouponRecord | null;
    onClose: () => void;
}) {
    const isEdit = coupon !== null;

    const { data, setData, post, put, processing, errors } = useForm<{
        code: string;
        name: string;
        description: string;
        type: CouponType;
        value: string;
        max_discount: string;
        min_order_amount: string;
        starts_at: string;
        ends_at: string;
        usage_limit: string;
        channel: CouponChannel;
        is_active: boolean;
    }>({
        code: coupon?.code ?? '',
        name: coupon?.name ?? '',
        description: coupon?.description ?? '',
        type: coupon?.type ?? 'percent',
        value: coupon ? String(coupon.value) : '',
        max_discount:
            coupon?.max_discount !== null && coupon?.max_discount !== undefined
                ? String(coupon.max_discount)
                : '',
        min_order_amount:
            coupon?.min_order_amount !== null &&
            coupon?.min_order_amount !== undefined
                ? String(coupon.min_order_amount)
                : '',
        starts_at: coupon?.starts_at_input ?? '',
        ends_at: coupon?.ends_at_input ?? '',
        usage_limit:
            coupon?.usage_limit !== null && coupon?.usage_limit !== undefined
                ? String(coupon.usage_limit)
                : '',
        channel: coupon?.channel ?? 'all',
        is_active: coupon?.is_active ?? true,
    });

    const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();

        const options = {
            preserveScroll: true,
            onSuccess: () => onClose(),
        };

        if (isEdit) {
            put(`/discounts/${coupon.id}`, options);
        } else {
            post('/discounts', options);
        }
    };

    return (
        <form onSubmit={handleSubmit} className="flex min-h-0 flex-1 flex-col">
            <DialogHeader className="mb-0 shrink-0 border-b border-border px-6 py-4 text-left">
                <DialogTitle>
                    {isEdit ? `Edit Coupon ${coupon.code}` : 'Create Coupon'}
                </DialogTitle>
                <DialogDescription>
                    Configure discount rules, optional schedule, quota, and
                    minimum purchase requirement.
                </DialogDescription>
            </DialogHeader>

            <div className="min-h-0 flex-1 space-y-4 overflow-y-auto overscroll-contain px-6 py-5">
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div className="space-y-1.5">
                        <Label htmlFor="coupon-code" required>
                            Coupon Code
                        </Label>
                        <Input
                            id="coupon-code"
                            value={data.code}
                            onChange={(event) =>
                                setData(
                                    'code',
                                    event.target.value.toUpperCase(),
                                )
                            }
                            placeholder="NGOPISORE20"
                            maxLength={64}
                            autoCapitalize="characters"
                            autoComplete="off"
                            className="h-11 font-mono text-base uppercase md:text-sm"
                            required
                        />
                        <InputError message={errors.code} />
                    </div>

                    <div className="space-y-1.5">
                        <Label htmlFor="coupon-name" required>
                            Name
                        </Label>
                        <Input
                            id="coupon-name"
                            value={data.name}
                            onChange={(event) =>
                                setData('name', event.target.value)
                            }
                            placeholder="Afternoon Coffee Promo"
                            maxLength={120}
                            className="h-11 text-base md:text-sm"
                            required
                        />
                        <InputError message={errors.name} />
                    </div>
                </div>

                <div className="space-y-1.5">
                    <Label htmlFor="coupon-description">
                        Description{' '}
                        <span className="text-xs font-normal text-muted-foreground">
                            (Optional)
                        </span>
                    </Label>
                    <Textarea
                        id="coupon-description"
                        value={data.description}
                        onChange={(event) =>
                            setData('description', event.target.value)
                        }
                        placeholder="Internal note or promo details"
                        maxLength={500}
                        className="min-h-16 text-base md:text-sm"
                    />
                    <InputError message={errors.description} />
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div className="space-y-1.5">
                        <Label htmlFor="coupon-type" required>
                            Discount Type
                        </Label>
                        <Select
                            value={data.type}
                            onValueChange={(value) =>
                                setData('type', value as CouponType)
                            }
                        >
                            <SelectTrigger id="coupon-type" className="h-11">
                                <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                                <SelectItem value="percent">
                                    Percentage (%)
                                </SelectItem>
                                <SelectItem value="fixed">
                                    Fixed Amount (Rp)
                                </SelectItem>
                            </SelectContent>
                        </Select>
                        <InputError message={errors.type} />
                    </div>

                    <div className="space-y-1.5">
                        <Label htmlFor="coupon-value" required>
                            {data.type === 'percent'
                                ? 'Percentage (%)'
                                : 'Amount (Rp)'}
                        </Label>
                        <Input
                            id="coupon-value"
                            type="number"
                            step={data.type === 'percent' ? '0.01' : '1'}
                            min={data.type === 'percent' ? '0.01' : '1'}
                            max={data.type === 'percent' ? '100' : undefined}
                            value={data.value}
                            onChange={(event) =>
                                setData('value', event.target.value)
                            }
                            placeholder={
                                data.type === 'percent' ? '20' : '10000'
                            }
                            className="h-11 font-mono text-base tabular-nums md:text-sm"
                            required
                        />
                        <InputError message={errors.value} />
                    </div>
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    {data.type === 'percent' && (
                        <div className="space-y-1.5">
                            <Label htmlFor="coupon-max-discount">
                                Max Discount (Rp){' '}
                                <span className="text-xs font-normal text-muted-foreground">
                                    (Optional)
                                </span>
                            </Label>
                            <Input
                                id="coupon-max-discount"
                                type="number"
                                min="1"
                                step="1"
                                value={data.max_discount}
                                onChange={(event) =>
                                    setData('max_discount', event.target.value)
                                }
                                placeholder="15000"
                                className="h-11 font-mono text-base tabular-nums md:text-sm"
                            />
                            <InputError message={errors.max_discount} />
                        </div>
                    )}

                    <div className="space-y-1.5">
                        <Label htmlFor="coupon-min-order">
                            Minimum Purchase (Rp){' '}
                            <span className="text-xs font-normal text-muted-foreground">
                                (Optional)
                            </span>
                        </Label>
                        <Input
                            id="coupon-min-order"
                            type="number"
                            min="0"
                            step="1"
                            value={data.min_order_amount}
                            onChange={(event) =>
                                setData('min_order_amount', event.target.value)
                            }
                            placeholder="50000"
                            className="h-11 font-mono text-base tabular-nums md:text-sm"
                        />
                        <p className="text-xs text-muted-foreground">
                            Leave empty for no minimum purchase.
                        </p>
                        <InputError message={errors.min_order_amount} />
                    </div>
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div className="space-y-1.5">
                        <Label htmlFor="coupon-channel" required>
                            Sales Channel
                        </Label>
                        <Select
                            value={data.channel}
                            onValueChange={(value) =>
                                setData('channel', value as CouponChannel)
                            }
                        >
                            <SelectTrigger id="coupon-channel" className="h-11">
                                <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                                <SelectItem value="all">
                                    All Channels
                                </SelectItem>
                                <SelectItem value="cashier">
                                    Cashier (POS) Only
                                </SelectItem>
                                <SelectItem value="online_ordering">
                                    Online Ordering Only
                                </SelectItem>
                            </SelectContent>
                        </Select>
                        <InputError message={errors.channel} />
                    </div>

                    <div className="space-y-1.5">
                        <Label htmlFor="coupon-usage-limit">
                            Usage Quota{' '}
                            <span className="text-xs font-normal text-muted-foreground">
                                (Optional)
                            </span>
                        </Label>
                        <Input
                            id="coupon-usage-limit"
                            type="number"
                            min="1"
                            step="1"
                            value={data.usage_limit}
                            onChange={(event) =>
                                setData('usage_limit', event.target.value)
                            }
                            placeholder="100"
                            className="h-11 font-mono text-base tabular-nums md:text-sm"
                        />
                        <p className="text-xs text-muted-foreground">
                            Leave empty for unlimited uses.
                        </p>
                        <InputError message={errors.usage_limit} />
                    </div>
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div className="space-y-1.5">
                        <Label htmlFor="coupon-starts-at">
                            Starts At{' '}
                            <span className="text-xs font-normal text-muted-foreground">
                                (Optional)
                            </span>
                        </Label>
                        <Input
                            id="coupon-starts-at"
                            type="datetime-local"
                            value={data.starts_at}
                            onChange={(event) =>
                                setData('starts_at', event.target.value)
                            }
                            className="h-11 text-base md:text-sm"
                        />
                        <InputError message={errors.starts_at} />
                    </div>

                    <div className="space-y-1.5">
                        <Label htmlFor="coupon-ends-at">
                            Ends At{' '}
                            <span className="text-xs font-normal text-muted-foreground">
                                (Optional)
                            </span>
                        </Label>
                        <Input
                            id="coupon-ends-at"
                            type="datetime-local"
                            value={data.ends_at}
                            onChange={(event) =>
                                setData('ends_at', event.target.value)
                            }
                            className="h-11 text-base md:text-sm"
                        />
                        <InputError message={errors.ends_at} />
                    </div>
                </div>

                <div className="flex items-center justify-between rounded-lg border border-border bg-muted/40 px-4 py-3">
                    <div className="space-y-0.5">
                        <Label
                            htmlFor="coupon-is-active"
                            className="font-medium"
                        >
                            Active
                        </Label>
                        <p className="text-xs text-zinc-600 dark:text-zinc-300">
                            Allow customers and cashiers to redeem this coupon.
                        </p>
                    </div>
                    <Switch
                        id="coupon-is-active"
                        checked={data.is_active}
                        onCheckedChange={(checked) =>
                            setData('is_active', checked)
                        }
                    />
                </div>
            </div>

            <DialogFooter className="shrink-0 gap-2 border-t border-border bg-muted/30 px-6 py-4">
                <Button
                    type="button"
                    variant="outline"
                    onClick={onClose}
                    className="min-h-10"
                >
                    Cancel
                </Button>
                <Button
                    type="submit"
                    disabled={processing}
                    className="min-h-10 gap-2"
                >
                    {processing && (
                        <Loader2
                            className="size-4 animate-spin"
                            aria-hidden="true"
                        />
                    )}
                    {isEdit ? 'Save Changes' : 'Create Coupon'}
                </Button>
            </DialogFooter>
        </form>
    );
}

export function CouponFormDialog({
    open,
    onOpenChange,
    coupon,
}: CouponFormDialogProps) {
    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="flex max-h-[90vh] flex-col gap-0 overflow-hidden p-0 sm:max-w-xl">
                {open && (
                    <CouponFormBody
                        key={coupon?.id ?? 'new'}
                        coupon={coupon}
                        onClose={() => onOpenChange(false)}
                    />
                )}
            </DialogContent>
        </Dialog>
    );
}
