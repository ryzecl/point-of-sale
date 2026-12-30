import { router } from '@inertiajs/react';
import type { ColumnDef } from '@tanstack/react-table';
import { Trash2 } from 'lucide-react';
import { DeleteConfirmDialog } from '@/components/delete-confirm-dialog';
import { Button } from '@/components/ui/button';
import type { Category } from '@/types';
import FormCategory from './components/FormCategory';

export const columns = (
    canUpdate: boolean,
    canDelete: boolean,
): ColumnDef<Category>[] => [
    {
        id: 'No',
        header: 'No',
        cell: ({ row }) => row.index + 1,
        meta: {
            className: 'w-10 text-center',
        },
    },
    {
        accessorKey: 'cat_name',
        header: 'Category Name',
        meta: {
            className: 'capitalize',
        },
    },
    {
        accessorKey: 'description',
        header: 'Description',
        meta: {
            className: 'capitalize',
        },
    },
    {
        id: 'actions',
        header: 'Actions',
        meta: {
            className: 'w-32 text-center',
        },
        cell: ({ row }) => {
            const category = row.original;

            return (
                <div className="flex items-center justify-center gap-1">
                    {canUpdate && <FormCategory category={category} />}
                    {canDelete && (
                        <DeleteConfirmDialog
                            description={
                                <>
                                    Do you really want to delete category{' '}
                                    <b>{category.cat_name}</b>? This action
                                    cannot be undone.
                                </>
                            }
                            onConfirm={() =>
                                router.delete(`/categories/${category.id}`)
                            }
                            trigger={
                                <Button
                                    type="button"
                                    variant="ghost"
                                    size="icon"
                                    aria-label={`Delete category ${category.cat_name}`}
                                    className="h-10 w-10 text-muted-foreground hover:text-destructive sm:h-8 sm:w-8"
                                >
                                    <Trash2
                                        className="h-4 w-4"
                                        aria-hidden="true"
                                    />
                                </Button>
                            }
                        />
                    )}
                </div>
            );
        },
    },
];
