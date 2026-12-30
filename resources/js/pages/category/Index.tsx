import { Head, router } from '@inertiajs/react';
import { DataTable } from '@/components/ui/data-table';
import { useFilter } from '@/hooks/use-filter';
import { usePermission } from '@/hooks/use-permission';
import type { Category } from '@/types';
import { columns } from './columns';
import FormCategory from './components/FormCategory';

interface IndexProps {
    categories: {
        data: Category[];
        meta: {
            current_page: number;
            last_page: number;
            from: number;
            to: number;
            total: number;
            per_page: number;
        };
    };
    filters?: {
        search?: string;
        perPage?: string;
    };
}

export default function Index({ categories, filters = {} }: IndexProps) {
    const { hasPermission } = usePermission();
    const canCreate = hasPermission('category.create');
    const canUpdate = hasPermission('category.update');
    const canDelete = hasPermission('category.delete');

    const { search, setSearch } = useFilter({
        routeName: '/categories',
        initialFilters: filters,
    });

    const handlePageChange = (page: number) => {
        router.get(
            '/categories',
            { ...filters, page },
            { preserveState: true, replace: true },
        );
    };

    const handlePerPageChange = (perPage: number) => {
        router.get(
            '/categories',
            { ...filters, perPage, page: 1 },
            { preserveState: true, replace: true },
        );
    };

    return (
        <>
            <Head title="Category Management" />
            <div className="container mx-auto">
                <DataTable
                    columns={columns(canUpdate, canDelete)}
                    data={categories.data}
                    searchPlaceholder="Search categories..."
                    searchValue={search}
                    onSearch={setSearch}
                    meta={categories.meta}
                    onPageChange={handlePageChange}
                    onPerPageChange={handlePerPageChange}
                    toolbar={canCreate ? <FormCategory /> : undefined}
                />
            </div>
        </>
    );
}

Index.layout = {
    breadcrumbs: [{ title: 'Category Management', href: '/categories' }],
};
