import { Head, router } from '@inertiajs/react';
import { DataTable } from '@/components/ui/data-table';
import { useFilter } from '@/hooks/use-filter';
import { usePermission } from '@/hooks/use-permission';
import type { Role } from '@/types';
import { columns } from './columns';
import FormRole from './components/FormRole';

interface IndexProps {
    roles: {
        data: Role[];
        meta: {
            current_page: number;
            last_page: number;
            from: number;
            to: number;
            total: number;
            per_page: number;
        };
    };
    all_permissions: string[];
    filters?: {
        search?: string;
        perPage?: string;
    };
}

export default function Index({
    roles,
    all_permissions,
    filters = {},
}: IndexProps) {
    const { hasPermission } = usePermission();
    const canCreate = hasPermission('role.create');
    const canUpdate = hasPermission('role.update');
    const canDelete = hasPermission('role.delete');

    const { search, setSearch } = useFilter({
        routeName: '/roles',
        initialFilters: filters,
    });

    const handlePageChange = (page: number) => {
        router.get(
            '/roles',
            { ...filters, page },
            { preserveState: true, replace: true },
        );
    };

    const handlePerPageChange = (perPage: number) => {
        router.get(
            '/roles',
            { ...filters, perPage, page: 1 },
            { preserveState: true, replace: true },
        );
    };

    return (
        <>
            <Head title="Role Management" />
            <div className="container mx-auto">
                <DataTable
                    columns={columns(canUpdate, canDelete, all_permissions)}
                    data={roles.data}
                    searchPlaceholder="Search roles..."
                    searchValue={search}
                    onSearch={setSearch}
                    meta={roles.meta}
                    onPageChange={handlePageChange}
                    onPerPageChange={handlePerPageChange}
                    toolbar={
                        canCreate ? (
                            <FormRole all_permissions={all_permissions} />
                        ) : undefined
                    }
                />
            </div>
        </>
    );
}

Index.layout = {
    breadcrumbs: [{ title: 'Role Management', href: '/roles' }],
};
