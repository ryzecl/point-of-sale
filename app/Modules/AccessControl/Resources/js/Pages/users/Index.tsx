import { Head, router } from '@inertiajs/react';
import { DataTable } from '@/components/ui/data-table';
import { useFilter } from '@/hooks/use-filter';
import { usePermission } from '@/hooks/use-permission';
import type { Role, User } from '@/types';
import { columns } from './columns';
import FormUser from './components/FormUser';

interface IndexProps {
    users: {
        data: User[];
        meta: {
            current_page: number;
            last_page: number;
            from: number;
            to: number;
            total: number;
            per_page: number;
        };
    };
    roles: { data: Role[] };
    all_permissions: string[];
    filters?: {
        search?: string;
        perPage?: string;
    };
}

export default function Index({
    users,
    roles,
    all_permissions,
    filters = {},
}: IndexProps) {
    const { hasPermission } = usePermission();
    const canCreate = hasPermission('user.create');
    const canUpdate = hasPermission('user.update');
    const canDelete = hasPermission('user.delete');

    const { search, setSearch } = useFilter({
        routeName: '/users',
        initialFilters: filters,
    });

    const handlePageChange = (page: number) => {
        router.get(
            '/users',
            { ...filters, page },
            { preserveState: true, replace: true },
        );
    };

    const handlePerPageChange = (perPage: number) => {
        router.get(
            '/users',
            { ...filters, perPage, page: 1 },
            { preserveState: true, replace: true },
        );
    };

    return (
        <>
            <Head title="User Management" />
            <div className="container mx-auto">
                <DataTable
                    columns={columns(
                        roles.data,
                        all_permissions,
                        canUpdate,
                        canDelete,
                    )}
                    data={users.data}
                    searchPlaceholder="Search users..."
                    searchValue={search}
                    onSearch={setSearch}
                    meta={users.meta}
                    onPageChange={handlePageChange}
                    onPerPageChange={handlePerPageChange}
                    toolbar={
                        canCreate ? (
                            <FormUser
                                roles={roles.data}
                                allPermissions={all_permissions}
                            />
                        ) : undefined
                    }
                />
            </div>
        </>
    );
}

Index.layout = {
    breadcrumbs: [{ title: 'User Management', href: '/users' }],
};
