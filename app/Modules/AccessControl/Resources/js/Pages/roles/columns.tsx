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
import type { Role } from '@/types';
import { formatPermissionLabel } from '../../Components/PermissionMatrix';
import FormRole from './components/FormRole';

function RoleRowActions({
    role,
    allPermissions,
    canUpdate,
    canDelete,
}: {
    role: Role;
    allPermissions: string[];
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
                        aria-label={`Actions for role ${role.role_name}`}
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
                <FormRole
                    role={role}
                    all_permissions={allPermissions}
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
                            Do you really want to delete role{' '}
                            <b>{role.role_name}</b>? This action cannot be
                            undone.
                        </>
                    }
                    onConfirm={() => router.delete(`/roles/${role.id}`)}
                />
            )}
        </div>
    );
}

export const columns = (
    canUpdate: boolean,
    canDelete: boolean,
    all_permissions: string[],
): ColumnDef<Role>[] => [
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
        accessorKey: 'role_name',
        header: 'Role Name',
        meta: {
            className: 'capitalize font-medium',
        },
    },
    {
        accessorKey: 'permissions',
        header: 'Permissions',
        cell: ({ row }) => {
            const permissions = row.original.permissions ?? [];
            const visible = permissions.slice(0, 5);
            const remaining = permissions.length - visible.length;

            if (permissions.length === 0) {
                return (
                    <span className="text-xs text-muted-foreground">
                        No permissions
                    </span>
                );
            }

            return (
                <div className="flex max-w-[420px] flex-wrap gap-1">
                    {visible.map((permission) => (
                        <span
                            key={permission}
                            className="rounded border border-border bg-secondary px-1.5 py-0.5 text-[11px] font-medium text-secondary-foreground"
                        >
                            {formatPermissionLabel(permission)}
                        </span>
                    ))}
                    {remaining > 0 && (
                        <span
                            title={permissions
                                .slice(5)
                                .map(formatPermissionLabel)
                                .join(', ')}
                            className="rounded border border-border bg-muted px-1.5 py-0.5 text-[11px] font-medium text-zinc-600 tabular-nums dark:text-zinc-300"
                        >
                            +{remaining} more
                        </span>
                    )}
                </div>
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
            <RoleRowActions
                role={row.original}
                allPermissions={all_permissions}
                canUpdate={canUpdate}
                canDelete={canDelete}
            />
        ),
    },
];
