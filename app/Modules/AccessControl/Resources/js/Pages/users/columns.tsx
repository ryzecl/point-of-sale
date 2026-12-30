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
import type { Role, User } from '@/types';
import FormUser from './components/FormUser';

function UserRowActions({
    user,
    roles,
    allPermissions,
    canUpdate,
    canDelete,
}: {
    user: User;
    roles: Role[];
    allPermissions: string[];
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
                        aria-label={`Actions for user ${user.name}`}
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
                        onSelect={() => router.get(`/users/${user.id}`)}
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
                <FormUser
                    user={user}
                    roles={roles}
                    allPermissions={allPermissions}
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
                            Do you really want to delete user <b>{user.name}</b>
                            ? This action cannot be undone.
                        </>
                    }
                    onConfirm={() => router.delete(`/users/${user.id}`)}
                />
            )}
        </div>
    );
}

export const columns = (
    roles: Role[],
    allPermissions: string[],
    canUpdate: boolean,
    canDelete: boolean,
): ColumnDef<User>[] => [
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
        accessorKey: 'name',
        header: 'Name',
        cell: ({ row }) => (
            <Link
                href={`/users/${row.original.id}`}
                className="font-medium text-foreground capitalize underline-offset-4 hover:underline"
            >
                {row.original.name}
            </Link>
        ),
    },
    {
        accessorKey: 'email',
        header: 'Email',
    },
    {
        accessorKey: 'role.role_name',
        header: 'Role & Access',
        cell: ({ row }) => {
            const roleName = row.original.role?.role_name ?? 'No role';
            const extraCount = row.original.direct_permissions?.length ?? 0;
            const revokedCount = row.original.revoked_permissions?.length ?? 0;

            return (
                <div className="flex flex-wrap items-center gap-1.5">
                    <Badge variant="secondary" className="capitalize">
                        {roleName.replace(/_/g, ' ')}
                    </Badge>
                    {row.original.has_custom_permissions && (
                        <Badge className="border border-blue-200 bg-blue-100 font-mono text-[10px] text-blue-800 tabular-nums dark:border-blue-800/60 dark:bg-blue-950/60 dark:text-blue-300">
                            Custom (+{extraCount} / -{revokedCount})
                        </Badge>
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
            <UserRowActions
                user={row.original}
                roles={roles}
                allPermissions={allPermissions}
                canUpdate={canUpdate}
                canDelete={canDelete}
            />
        ),
    },
];
