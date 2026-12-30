import { Link, router } from '@inertiajs/react';
import type { ColumnDef } from '@tanstack/react-table';
import { Eye, MoreHorizontal, Pencil, Trash2 } from 'lucide-react';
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
import type { Role, User } from '@/types';
import FormUser from './components/FormUser';

function UserRowActions({
    user,
    roles,
    canUpdate,
    canDelete,
}: {
    user: User;
    roles: Role[];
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
                            Do you really want to delete user{' '}
                            <b>{user.name}</b>? This action cannot be undone.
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
        header: 'Role',
        meta: {
            className: 'capitalize',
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
                canUpdate={canUpdate}
                canDelete={canDelete}
            />
        ),
    },
];
