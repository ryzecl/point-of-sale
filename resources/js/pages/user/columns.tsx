import { router } from '@inertiajs/react';
import type { ColumnDef } from '@tanstack/react-table';
import { Eye, Trash2 } from 'lucide-react';
import { DeleteConfirmDialog } from '@/components/delete-confirm-dialog';
import { Button } from '@/components/ui/button';
import type { Role, User } from '@/types';
import FormUser from './components/FormUser';

export const columns = (
    roles: Role[],
    canUpdate: boolean,
    canDelete: boolean,
): ColumnDef<User>[] => [
    {
        id: 'No',
        header: 'No',
        cell: ({ row }) => row.index + 1,
        meta: {
            className: 'w-10 text-center',
        },
    },
    {
        accessorKey: 'name',
        header: 'Name',
        meta: {
            className: 'capitalize',
        },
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
            className: 'w-32 text-center',
        },
        cell: ({ row }) => {
            const user = row.original;

            return (
                <div className="flex items-center justify-center gap-1">
                    <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        aria-label={`View user ${user.name}`}
                        className="h-10 w-10 text-muted-foreground transition-colors hover:text-primary sm:h-8 sm:w-8"
                        onClick={() => router.get(`/users/${user.id}`)}
                    >
                        <Eye className="h-4 w-4" aria-hidden="true" />
                    </Button>
                    {canUpdate && <FormUser user={user} roles={roles} />}
                    {canDelete && (
                        <DeleteConfirmDialog
                            description={
                                <>
                                    Do you really want to delete user{' '}
                                    <b>{user.name}</b>? This action cannot be
                                    undone.
                                </>
                            }
                            onConfirm={() => router.delete(`/users/${user.id}`)}
                            trigger={
                                <Button
                                    type="button"
                                    variant="ghost"
                                    size="icon"
                                    aria-label={`Delete user ${user.name}`}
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
