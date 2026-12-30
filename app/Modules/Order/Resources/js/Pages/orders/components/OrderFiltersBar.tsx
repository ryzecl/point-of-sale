import { usePage } from '@inertiajs/react';
import { Calendar, Check, ChevronDown, CreditCard, Tag } from 'lucide-react';
import { useState } from 'react';
import type { ActiveFilterChip } from '@/components/active-filter-chips';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
    Popover,
    PopoverContent,
    PopoverTrigger,
} from '@/components/ui/popover';
import { cn } from '@/lib/utils';
import type { PublicAppSettings } from '@/types';
import OrderFilter from './OrderFilter';

interface OrderFilterValues {
    status?: string;
    date_from?: string;
    date_to?: string;
    payment_method?: string;
}

interface OrderFiltersBarProps {
    filters: OrderFilterValues;
    onFilter: (filters: OrderFilterValues) => void;
    onReset: () => void;
}

const statusOptions = [
    { value: 'pending', label: 'Pending' },
    { value: 'settlement', label: 'Settled' },
    { value: 'cooked', label: 'Cooked' },
    { value: 'served', label: 'Served' },
    { value: 'cancel,expire', label: 'Cancelled & Expired' },
    { value: 'cancel', label: 'Cancelled' },
    { value: 'expire', label: 'Expired' },
];

const paymentOptions = [
    { value: 'cash', label: 'Cash' },
    { value: 'transfer', label: 'Transfer' },
];

export function OrderFiltersBar({
    filters,
    onFilter,
    onReset,
}: OrderFiltersBarProps) {
    const [statusOpen, setStatusOpen] = useState(false);
    const [paymentOpen, setPaymentOpen] = useState(false);
    const [dateOpen, setDateOpen] = useState(false);
    const [draftFrom, setDraftFrom] = useState(filters.date_from || '');
    const [draftTo, setDraftTo] = useState(filters.date_to || '');

    const { appSettings } = usePage<{ appSettings?: PublicAppSettings }>()
        .props;
    const kitchenEnabled = appSettings?.modules?.kitchen_workflow ?? true;
    const visibleStatusOptions = statusOptions.filter(
        (option) =>
            option.value !== 'cooked' ||
            kitchenEnabled ||
            filters.status === 'cooked',
    );

    const selectedStatus = statusOptions.find((o) => o.value === filters.status);
    const selectedPayment = paymentOptions.find(
        (o) => o.value === filters.payment_method,
    );
    const hasDateFilter = Boolean(filters.date_from || filters.date_to);

    const handleDateOpenChange = (nextOpen: boolean) => {
        if (nextOpen) {
            setDraftFrom(filters.date_from || '');
            setDraftTo(filters.date_to || '');
        }

        setDateOpen(nextOpen);
    };

    const handleApplyDate = () => {
        onFilter({
            date_from: draftFrom || undefined,
            date_to: draftTo || undefined,
        });
        setDateOpen(false);
    };

    const handleClearDate = () => {
        setDraftFrom('');
        setDraftTo('');
        onFilter({ date_from: undefined, date_to: undefined });
        setDateOpen(false);
    };

    return (
        <>
            <div className="hidden items-center gap-2 md:flex">
                <Popover open={statusOpen} onOpenChange={setStatusOpen}>
                    <PopoverTrigger asChild>
                        <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            className={cn(
                                'h-9 border-dashed px-3',
                                filters.status && 'border-primary/60',
                            )}
                        >
                            <Tag
                                className="mr-1.5 h-3.5 w-3.5 text-muted-foreground"
                                aria-hidden="true"
                            />
                            <span>Status</span>
                            {filters.status && (
                                <span className="ml-1.5 rounded bg-muted px-1.5 py-0.5 text-[11px] font-medium capitalize">
                                    {selectedStatus?.label ??
                                        filters.status.replace(',', ' / ')}
                                </span>
                            )}
                            <ChevronDown
                                className="ml-1 h-3.5 w-3.5 text-muted-foreground"
                                aria-hidden="true"
                            />
                        </Button>
                    </PopoverTrigger>
                    <PopoverContent className="w-48 p-1">
                        <button
                            type="button"
                            onClick={() => {
                                onFilter({ status: undefined });
                                setStatusOpen(false);
                            }}
                            className="flex w-full items-center justify-between rounded-sm px-2.5 py-1.5 text-sm hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
                        >
                            <span>All Status</span>
                            {!filters.status && (
                                <Check
                                    className="h-3.5 w-3.5"
                                    aria-hidden="true"
                                />
                            )}
                        </button>
                        {visibleStatusOptions.map((option) => {
                            const isSelected = filters.status === option.value;

                            return (
                                <button
                                    key={option.value}
                                    type="button"
                                    onClick={() => {
                                        onFilter({
                                            status: isSelected
                                                ? undefined
                                                : option.value,
                                        });
                                        setStatusOpen(false);
                                    }}
                                    className="flex w-full items-center justify-between rounded-sm px-2.5 py-1.5 text-sm hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
                                >
                                    <span>{option.label}</span>
                                    {isSelected && (
                                        <Check
                                            className="h-3.5 w-3.5"
                                            aria-hidden="true"
                                        />
                                    )}
                                </button>
                            );
                        })}
                    </PopoverContent>
                </Popover>

                <Popover open={paymentOpen} onOpenChange={setPaymentOpen}>
                    <PopoverTrigger asChild>
                        <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            className={cn(
                                'h-9 border-dashed px-3',
                                selectedPayment && 'border-primary/60',
                            )}
                        >
                            <CreditCard
                                className="mr-1.5 h-3.5 w-3.5 text-muted-foreground"
                                aria-hidden="true"
                            />
                            <span>Payment</span>
                            {selectedPayment && (
                                <span className="ml-1.5 rounded bg-muted px-1.5 py-0.5 text-[11px] font-medium">
                                    {selectedPayment.label}
                                </span>
                            )}
                            <ChevronDown
                                className="ml-1 h-3.5 w-3.5 text-muted-foreground"
                                aria-hidden="true"
                            />
                        </Button>
                    </PopoverTrigger>
                    <PopoverContent className="w-44 p-1">
                        <button
                            type="button"
                            onClick={() => {
                                onFilter({ payment_method: undefined });
                                setPaymentOpen(false);
                            }}
                            className="flex w-full items-center justify-between rounded-sm px-2.5 py-1.5 text-sm hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
                        >
                            <span>All Methods</span>
                            {!filters.payment_method && (
                                <Check
                                    className="h-3.5 w-3.5"
                                    aria-hidden="true"
                                />
                            )}
                        </button>
                        {paymentOptions.map((option) => {
                            const isSelected =
                                filters.payment_method === option.value;

                            return (
                                <button
                                    key={option.value}
                                    type="button"
                                    onClick={() => {
                                        onFilter({
                                            payment_method: isSelected
                                                ? undefined
                                                : option.value,
                                        });
                                        setPaymentOpen(false);
                                    }}
                                    className="flex w-full items-center justify-between rounded-sm px-2.5 py-1.5 text-sm hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
                                >
                                    <span>{option.label}</span>
                                    {isSelected && (
                                        <Check
                                            className="h-3.5 w-3.5"
                                            aria-hidden="true"
                                        />
                                    )}
                                </button>
                            );
                        })}
                    </PopoverContent>
                </Popover>

                <Popover open={dateOpen} onOpenChange={handleDateOpenChange}>
                    <PopoverTrigger asChild>
                        <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            className={cn(
                                'h-9 border-dashed px-3',
                                hasDateFilter && 'border-primary/60',
                            )}
                        >
                            <Calendar
                                className="mr-1.5 h-3.5 w-3.5 text-muted-foreground"
                                aria-hidden="true"
                            />
                            <span>Date</span>
                            {hasDateFilter && (
                                <span className="ml-1.5 rounded bg-muted px-1.5 py-0.5 text-[11px] font-medium">
                                    Active
                                </span>
                            )}
                            <ChevronDown
                                className="ml-1 h-3.5 w-3.5 text-muted-foreground"
                                aria-hidden="true"
                            />
                        </Button>
                    </PopoverTrigger>
                    <PopoverContent className="w-72 space-y-3 p-3">
                        <div className="grid grid-cols-2 gap-2">
                            <div className="space-y-1">
                                <Label
                                    htmlFor="filter-date-from"
                                    className="text-xs"
                                >
                                    From
                                </Label>
                                <Input
                                    id="filter-date-from"
                                    type="date"
                                    className="h-9 text-xs"
                                    value={draftFrom}
                                    onChange={(e) =>
                                        setDraftFrom(e.target.value)
                                    }
                                />
                            </div>
                            <div className="space-y-1">
                                <Label
                                    htmlFor="filter-date-to"
                                    className="text-xs"
                                >
                                    To
                                </Label>
                                <Input
                                    id="filter-date-to"
                                    type="date"
                                    className="h-9 text-xs"
                                    value={draftTo}
                                    onChange={(e) => setDraftTo(e.target.value)}
                                />
                            </div>
                        </div>
                        <div className="flex items-center justify-between gap-2">
                            <Button
                                type="button"
                                variant="ghost"
                                size="sm"
                                className="h-8 px-2 text-xs"
                                onClick={handleClearDate}
                            >
                                Clear
                            </Button>
                            <Button
                                type="button"
                                size="sm"
                                className="h-8 px-3 text-xs"
                                onClick={handleApplyDate}
                            >
                                Apply
                            </Button>
                        </div>
                    </PopoverContent>
                </Popover>
            </div>

            <div className="md:hidden">
                <OrderFilter
                    initialFilters={filters}
                    onFilter={onFilter}
                    onReset={onReset}
                />
            </div>
        </>
    );
}

export function buildOrderFilterChips(
    filters: OrderFilterValues,
    onFilter: (next: OrderFilterValues) => void,
): ActiveFilterChip[] {
    const chips: ActiveFilterChip[] = [];

    if (filters.status) {
        const option = statusOptions.find((o) => o.value === filters.status);
        chips.push({
            key: 'status',
            label: 'Status',
            value: option?.label ?? filters.status.replace(',', ' / '),
            onRemove: () => onFilter({ status: undefined }),
        });
    }

    if (filters.payment_method) {
        chips.push({
            key: 'payment_method',
            label: 'Payment',
            value: filters.payment_method,
            onRemove: () => onFilter({ payment_method: undefined }),
        });
    }

    if (filters.date_from || filters.date_to) {
        chips.push({
            key: 'date_range',
            label: 'Date',
            value: `${filters.date_from || 'Any'} to ${filters.date_to || 'Any'}`,
            onRemove: () =>
                onFilter({ date_from: undefined, date_to: undefined }),
        });
    }

    return chips;
}
