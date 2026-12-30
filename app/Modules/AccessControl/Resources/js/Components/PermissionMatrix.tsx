import { RotateCcw } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Label } from '@/components/ui/label';

export const PERMISSION_LABELS: Record<string, string> = {
    'dashboard.view': 'View Dashboard',
    'pos.access': 'Access Cashier (POS)',
    'order.access': 'Manage Orders',
    'cash.shift.view': 'View Cash Closing',
    'cash.shift.open': 'Open Cash Shift',
    'cash.shift.close': 'Close Cash Shift',
    'cash.movement.manage': 'Record Cash In/Out',
    'discount.manage': 'Manage Discounts',
    'item.view': 'View Menu Items',
    'item.create': 'Create Menu Items',
    'item.update': 'Edit Menu Items',
    'item.delete': 'Delete Menu Items',
    'category.view': 'View Categories',
    'category.create': 'Create Categories',
    'category.update': 'Edit Categories',
    'category.delete': 'Delete Categories',
    'report.view': 'View Sales Reports',
    'user.view': 'View Users',
    'user.create': 'Create Users',
    'user.update': 'Edit Users',
    'user.delete': 'Delete Users',
    'role.view': 'View Roles',
    'role.create': 'Create Roles',
    'role.update': 'Edit Roles',
    'role.delete': 'Delete Roles',
    'setting.store.manage': 'Manage Store & Tax',
    'setting.payment.manage': 'Manage Payment Gateway',
    'setting.modules.manage': 'Manage Feature Modules',
};

const GROUP_ORDER = [
    'Overview',
    'Operations',
    'Catalog',
    'Analytics',
    'Access Control',
    'System Settings',
    'Other',
];

function getPermissionGroup(permission: string): string {
    if (permission.startsWith('dashboard.')) {
        return 'Overview';
    }

    if (
        permission.startsWith('pos.') ||
        permission.startsWith('order.') ||
        permission.startsWith('cash.') ||
        permission.startsWith('discount.')
    ) {
        return 'Operations';
    }

    if (permission.startsWith('item.') || permission.startsWith('category.')) {
        return 'Catalog';
    }

    if (permission.startsWith('report.')) {
        return 'Analytics';
    }

    if (permission.startsWith('user.') || permission.startsWith('role.')) {
        return 'Access Control';
    }

    if (permission.startsWith('setting.')) {
        return 'System Settings';
    }

    return 'Other';
}

export function formatPermissionLabel(permission: string): string {
    return (
        PERMISSION_LABELS[permission] ??
        permission
            .replace(/[._]/g, ' ')
            .replace(/\b\w/g, (c) => c.toUpperCase())
    );
}

export function groupPermissions(
    permissions: string[],
): Array<{ name: string; items: string[] }> {
    const map = new Map<string, string[]>();

    for (const permission of permissions) {
        const group = getPermissionGroup(permission);
        const existing = map.get(group) ?? [];
        existing.push(permission);
        map.set(group, existing);
    }

    return GROUP_ORDER.filter((group) => map.has(group)).map((group) => ({
        name: group,
        items: map.get(group) ?? [],
    }));
}

interface PermissionMatrixProps {
    allPermissions: string[];
    selected: string[];
    onChange: (next: string[]) => void;
    roleBaseline?: string[];
    disabled?: boolean;
    idPrefix?: string;
}

export function PermissionMatrix({
    allPermissions,
    selected,
    onChange,
    roleBaseline,
    disabled = false,
    idPrefix = 'perm',
}: PermissionMatrixProps) {
    const groups = groupPermissions(allPermissions);
    const selectedSet = new Set(selected);
    const baselineSet = roleBaseline ? new Set(roleBaseline) : null;

    const extraCount = baselineSet
        ? selected.filter((p) => !baselineSet.has(p)).length
        : 0;
    const revokedCount = baselineSet
        ? roleBaseline!.filter((p) => !selectedSet.has(p)).length
        : 0;

    const toggleOne = (permission: string, checked: boolean) => {
        if (checked) {
            if (selectedSet.has(permission)) {
                return;
            }

            onChange([...selected, permission]);
        } else {
            onChange(selected.filter((item) => item !== permission));
        }
    };

    const toggleGroup = (items: string[], checked: boolean) => {
        if (checked) {
            const merged = Array.from(new Set([...selected, ...items]));
            onChange(merged);
        } else {
            const removeSet = new Set(items);
            onChange(selected.filter((item) => !removeSet.has(item)));
        }
    };

    return (
        <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-border bg-muted/40 px-3 py-2">
                <div className="flex flex-wrap items-center gap-2 text-xs">
                    <span className="font-medium text-foreground tabular-nums">
                        {selected.length} / {allPermissions.length} active
                    </span>
                    {baselineSet && extraCount > 0 && (
                        <Badge className="border border-emerald-200 bg-emerald-100 font-mono text-[10px] text-emerald-800 dark:border-emerald-800/60 dark:bg-emerald-950/60 dark:text-emerald-300">
                            +{extraCount} extra
                        </Badge>
                    )}
                    {baselineSet && revokedCount > 0 && (
                        <Badge className="border border-amber-200 bg-amber-100 font-mono text-[10px] text-amber-800 dark:border-amber-800/60 dark:bg-amber-950/60 dark:text-amber-300">
                            -{revokedCount} restricted
                        </Badge>
                    )}
                </div>

                <div className="flex flex-wrap items-center gap-1.5">
                    {baselineSet && (extraCount > 0 || revokedCount > 0) && (
                        <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            disabled={disabled}
                            onClick={() => onChange([...roleBaseline!])}
                            className="h-7 gap-1 px-2 text-xs"
                        >
                            <RotateCcw className="size-3" aria-hidden="true" />
                            Reset to Role
                        </Button>
                    )}
                    <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        disabled={disabled}
                        onClick={() => onChange([...allPermissions])}
                        className="h-7 px-2 text-xs"
                    >
                        Select All
                    </Button>
                    <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        disabled={disabled}
                        onClick={() => onChange([])}
                        className="h-7 px-2 text-xs"
                    >
                        Clear
                    </Button>
                </div>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                {groups.map((group) => {
                    const checkedCount = group.items.filter((p) =>
                        selectedSet.has(p),
                    ).length;
                    const allChecked =
                        group.items.length > 0 &&
                        checkedCount === group.items.length;
                    const groupId = `${idPrefix}-group-${group.name
                        .toLowerCase()
                        .replace(/\s+/g, '-')}`;

                    return (
                        <div
                            key={group.name}
                            className="overflow-hidden rounded-lg border border-border bg-card"
                        >
                            <div className="flex items-center justify-between border-b border-border bg-muted/40 px-3 py-2">
                                <div className="flex items-center gap-2">
                                    <Checkbox
                                        id={groupId}
                                        disabled={disabled}
                                        checked={allChecked}
                                        onCheckedChange={(checked) =>
                                            toggleGroup(
                                                group.items,
                                                checked === true,
                                            )
                                        }
                                    />
                                    <Label
                                        htmlFor={groupId}
                                        className="cursor-pointer text-xs font-semibold text-foreground"
                                    >
                                        {group.name}
                                    </Label>
                                </div>
                                <span className="text-[11px] text-zinc-600 tabular-nums dark:text-zinc-300">
                                    {checkedCount}/{group.items.length}
                                </span>
                            </div>

                            <div className="divide-y divide-border/60">
                                {group.items.map((permission) => {
                                    const isChecked =
                                        selectedSet.has(permission);
                                    const inBaseline =
                                        baselineSet?.has(permission) ?? false;
                                    const isExtra =
                                        baselineSet !== null &&
                                        isChecked &&
                                        !inBaseline;
                                    const isRevoked =
                                        baselineSet !== null &&
                                        !isChecked &&
                                        inBaseline;
                                    const inputId = `${idPrefix}-${permission}`;

                                    return (
                                        <div
                                            key={permission}
                                            className={`flex min-h-9 items-center justify-between gap-2 px-3 py-2 transition-colors ${
                                                isExtra
                                                    ? 'bg-emerald-50/70 dark:bg-emerald-950/25'
                                                    : isRevoked
                                                      ? 'bg-amber-50/70 dark:bg-amber-950/25'
                                                      : ''
                                            }`}
                                        >
                                            <div className="flex min-w-0 items-start gap-2.5">
                                                <Checkbox
                                                    id={inputId}
                                                    disabled={disabled}
                                                    checked={isChecked}
                                                    onCheckedChange={(
                                                        checked,
                                                    ) =>
                                                        toggleOne(
                                                            permission,
                                                            checked === true,
                                                        )
                                                    }
                                                    className="mt-0.5"
                                                />
                                                <Label
                                                    htmlFor={inputId}
                                                    className="flex min-w-0 cursor-pointer flex-col gap-0.5 leading-tight"
                                                >
                                                    <span className="text-xs font-medium text-foreground">
                                                        {formatPermissionLabel(
                                                            permission,
                                                        )}
                                                    </span>
                                                    <span className="truncate font-mono text-[10px] font-normal text-muted-foreground">
                                                        {permission}
                                                    </span>
                                                </Label>
                                            </div>

                                            {isExtra && (
                                                <span className="shrink-0 rounded border border-emerald-200 bg-emerald-100 px-1.5 py-0.5 font-mono text-[10px] font-medium text-emerald-800 dark:border-emerald-800/60 dark:bg-emerald-950/60 dark:text-emerald-300">
                                                    + Extra
                                                </span>
                                            )}
                                            {isRevoked && (
                                                <span className="shrink-0 rounded border border-amber-200 bg-amber-100 px-1.5 py-0.5 font-mono text-[10px] font-medium text-amber-800 dark:border-amber-800/60 dark:bg-amber-950/60 dark:text-amber-300">
                                                    Restricted
                                                </span>
                                            )}
                                        </div>
                                    );
                                })}
                            </div>
                        </div>
                    );
                })}
            </div>
        </div>
    );
}
