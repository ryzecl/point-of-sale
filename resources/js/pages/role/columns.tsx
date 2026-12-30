import { router } from '@inertiajs/react';
import type { ColumnDef } from '@tanstack/react-table';
import { Trash2 } from 'lucide-react';
import { DeleteConfirmDialog } from '@/components/delete-confirm-dialog';
import { Button } from '@/components/ui/button';
import type { Role } from '@/types';
import FormRole from './components/FormRole';

export const columns = (
    canUpdate: boolean,
    canDelete: boolean,
    all_permissions: string[],
): ColumnDef<Role>[] => [
    {
        id: 'No',
        header: 'No',
        cell: ({ row }) => row.index + 1,
        meta: {
            className: 'w-10 text-center',
        },
    },
    {
        accessorKey: 'role_name',
        header: 'Role Name',
        meta: {
            className: 'capitalize',
        },
    },
    {
        accessorKey: 'permissions',
        header: 'Permissions',
        cell: ({ row }) => (
            <div className="flex max-w-[400px] flex-wrap gap-1">
                {row.original.permissions?.map((p) => (
                    <span
                        key={p}
                        className="rounded bg-secondary px-1.5 py-0.5 text-[10px] font-medium"
                    >
                        {p.replace(/_/g, ' ')}
                    </span>
                ))}
            </div>
        ),
    },
    {
        id: 'actions',
        header: 'Actions',
        meta: {
            className: 'w-32 text-center',
        },
        cell: ({ row }) => {
            const role = row.original;

            return (
                <div className="flex items-center justify-center gap-1">
                    {canUpdate && (
                        <FormRole
                            role={role}
                            all_permissions={all_permissions}
                        />
                    )}
                    {canDelete && (
                        <DeleteConfirmDialog
                            description={
                                <>
                                    Do you really want to delete role{' '}
                                    <b>{role.role_name}</b>? This action cannot
                                    be undone.
                                </>
                            }
                            onConfirm={() => router.delete(`/roles/${role.id}`)}
                            trigger={
                                <Button
                                    type="button"
                                    variant="ghost"
                                    size="icon"
                                    aria-label={`Delete role ${role.role_name}`}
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
