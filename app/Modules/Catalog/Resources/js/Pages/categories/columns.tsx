import { router } from '@inertiajs/react';
import type { ColumnDef } from '@tanstack/react-table';
import { MoreHorizontal, Pencil, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { DeleteConfirmDialog } from '@/components/delete-confirm-dialog';
import { Button } from '@/components/ui/button';
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuSeparator,
    DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import type { Category } from '@/types';
import FormCategory from './components/FormCategory';

function CategoryRowActions({
    category,
    canUpdate,
    canDelete,
}: {
    category: Category;
    canUpdate: boolean;
    canDelete: boolean;
}) {
    const [editOpen, setEditOpen] = useState(false);
    const [deleteOpen, setDeleteOpen] = useState(false);

    if (!canUpdate && !canDelete) {
        return null;
    }

    return (
        <div className="flex items-center justify-center">
            <DropdownMenu>
                <DropdownMenuTrigger asChild>
                    <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        aria-label={`Actions for category ${category.cat_name}`}
                        className="h-10 w-10 text-muted-foreground hover:text-foreground sm:h-8 sm:w-8"
                    >
                        <MoreHorizontal
                            className="h-4 w-4"
                            aria-hidden="true"
                        />
                    </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-36">
                    {canUpdate && (
                        <DropdownMenuItem onSelect={() => setEditOpen(true)}>
                            <Pencil aria-hidden="true" />
                            Edit
                        </DropdownMenuItem>
                    )}
                    {canUpdate && canDelete && <DropdownMenuSeparator />}
                    {canDelete && (
                        <DropdownMenuItem
                            onSelect={() => setDeleteOpen(true)}
                            className="text-destructive focus:bg-destructive/10 focus:text-destructive dark:text-red-400 dark:focus:text-red-300"
                        >
                            <Trash2 aria-hidden="true" />
                            Delete
                        </DropdownMenuItem>
                    )}
                </DropdownMenuContent>
            </DropdownMenu>

            {canUpdate && (
                <FormCategory
                    category={category}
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
                            Do you really want to delete category{' '}
                            <b>{category.cat_name}</b>? This action cannot be
                            undone.
                        </>
                    }
                    onConfirm={() =>
                        router.delete(`/categories/${category.id}`)
                    }
                />
            )}
        </div>
    );
}

export const columns = (
    canUpdate: boolean,
    canDelete: boolean,
): ColumnDef<Category>[] => [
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
        accessorKey: 'cat_name',
        header: 'Category Name',
        meta: {
            className: 'capitalize font-medium',
        },
    },
    {
        accessorKey: 'description',
        header: 'Description',
        cell: ({ row }) => row.original.description || '-',
    },
    {
        id: 'actions',
        header: 'Actions',
        meta: {
            className: 'w-20 text-center',
        },
        cell: ({ row }) => (
            <CategoryRowActions
                category={row.original}
                canUpdate={canUpdate}
                canDelete={canDelete}
            />
        ),
    },
];
