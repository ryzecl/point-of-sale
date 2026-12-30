import { Link, router } from '@inertiajs/react';
import type { ColumnDef } from '@tanstack/react-table';
import { Eye, MoreHorizontal, Pencil, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { DeleteConfirmDialog } from '@/components/delete-confirm-dialog';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuSeparator,
    DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { formatCurrency } from '@/lib/format-utils';
import { getActiveBadgeClass, getStockBadgeClass } from '@/lib/status-styles';
import type { Category, Item } from '@/types';
import FormItem from './components/FormItem';

function ItemRowActions({
    item,
    categories,
    canUpdate,
    canDelete,
}: {
    item: Item;
    categories: Category[];
    canUpdate: boolean;
    canDelete: boolean;
}) {
    const [editOpen, setEditOpen] = useState(false);
    const [deleteOpen, setDeleteOpen] = useState(false);

    return (
        <div className="flex items-center justify-center">
            <DropdownMenu>
                <DropdownMenuTrigger asChild>
                    <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        aria-label={`Actions for item ${item.name}`}
                        className="h-10 w-10 text-muted-foreground hover:text-foreground sm:h-8 sm:w-8"
                    >
                        <MoreHorizontal
                            className="h-4 w-4"
                            aria-hidden="true"
                        />
                    </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-40">
                    <DropdownMenuItem
                        onSelect={() => router.get(`/items/${item.id}`)}
                    >
                        <Eye aria-hidden="true" />
                        View details
                    </DropdownMenuItem>
                    {canUpdate && (
                        <DropdownMenuItem onSelect={() => setEditOpen(true)}>
                            <Pencil aria-hidden="true" />
                            Edit
                        </DropdownMenuItem>
                    )}
                    {canDelete && (
                        <>
                            <DropdownMenuSeparator />
                            <DropdownMenuItem
                                onSelect={() => setDeleteOpen(true)}
                                className="text-destructive focus:bg-destructive/10 focus:text-destructive dark:text-red-400 dark:focus:text-red-300"
                            >
                                <Trash2 aria-hidden="true" />
                                Delete
                            </DropdownMenuItem>
                        </>
                    )}
                </DropdownMenuContent>
            </DropdownMenu>

            {canUpdate && (
                <FormItem
                    item={item}
                    categories={categories}
                    open={editOpen}
                    onOpenChange={setEditOpen}
                    hideTrigger
                />
            )}

            {canDelete && (
                <DeleteConfirmDialog
                    open={deleteOpen}
                    onOpenChange={setDeleteOpen}
                    description={
                        <>
                            Do you really want to delete item{' '}
                            <b>{item.name}</b>? This action cannot be undone.
                        </>
                    }
                    onConfirm={() => router.delete(`/items/${item.id}`)}
                />
            )}
        </div>
    );
}

export const columns = (
    categories: Category[],
    canUpdate: boolean,
    canDelete: boolean,
): ColumnDef<Item>[] => [
    {
        id: 'No',
        header: 'No',
        cell: ({ row }) => (
            <span className="tabular-nums">{row.index + 1}</span>
        ),
        meta: {
            className: 'w-10 text-center',
        },
    },
    {
        accessorKey: 'img',
        header: 'Image',
        cell: ({ row }) => {
            const item = row.original;
            const initialUrl = `https://ui-avatars.com/api/?name=${encodeURIComponent(item.name)}&background=random&color=fff`;

            return (
                <div className="flex items-center justify-center">
                    <div className="h-10 w-10 overflow-hidden rounded-md border border-border bg-muted">
                        <img
                            src={item.img || initialUrl}
                            alt={item.name}
                            className="h-full w-full object-cover"
                            onError={(e) => {
                                (e.target as HTMLImageElement).src = initialUrl;
                            }}
                        />
                    </div>
                </div>
            );
        },
    },
    {
        accessorKey: 'name',
        header: 'Name',
        cell: ({ row }) => (
            <Link
                href={`/items/${row.original.id}`}
                className="font-medium text-foreground capitalize underline-offset-4 hover:underline"
            >
                {row.original.name}
            </Link>
        ),
    },
    {
        accessorKey: 'description',
        header: 'Description',
        cell: ({ row }) => {
            const description = row.getValue('description') as string;

            return (
                <div
                    className="max-w-[150px] truncate md:max-w-[200px] lg:max-w-[300px]"
                    title={description}
                >
                    {description || '-'}
                </div>
            );
        },
    },
    {
        accessorKey: 'price',
        header: 'Price',
        cell: ({ row }) => (
            <span className="font-bold text-primary tabular-nums">
                {formatCurrency(Number(row.original.price))}
            </span>
        ),
    },
    {
        accessorKey: 'category.cat_name',
        header: 'Category',
        meta: {
            className: 'capitalize',
        },
    },
    {
        accessorKey: 'stock',
        header: 'Stock',
        cell: ({ row }) => {
            const stock = row.original.stock;
            const minStock = row.original.min_stock;

            return (
                <Badge
                    className={`tabular-nums ${getStockBadgeClass(stock, minStock)}`}
                >
                    {stock} / {minStock}
                </Badge>
            );
        },
    },
    {
        accessorKey: 'is_active',
        header: 'Status',
        cell: ({ row }) => {
            const isActive = row.original.is_active;

            return (
                <Badge className={getActiveBadgeClass(isActive)}>
                    {isActive ? 'Active' : 'Inactive'}
                </Badge>
            );
        },
    },
    {
        id: 'actions',
        header: 'Actions',
        meta: {
            className: 'w-20 text-center',
        },
        cell: ({ row }) => (
            <ItemRowActions
                item={row.original}
                categories={categories}
                canUpdate={canUpdate}
                canDelete={canDelete}
            />
        ),
    },
];
