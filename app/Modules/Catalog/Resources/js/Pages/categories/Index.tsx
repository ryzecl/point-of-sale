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
            <Head title="Product Categories" />
            <div className="container mx-auto">
                <header className="border-b border-border px-5 py-5">
                    <p className="font-mono text-xs font-semibold tracking-[0.12em] text-muted-foreground uppercase">
                        Catalog setup
                    </p>
                    <h1 className="mt-1 font-heading text-2xl font-semibold tracking-tight sm:text-3xl">
                        Product categories
                    </h1>
                    <p className="mt-1 max-w-2xl text-sm leading-6 text-muted-foreground">
                        Group products so the cashier and online menu are easier
                        to browse.
                    </p>
                </header>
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
    breadcrumbs: [{ title: 'Product Categories', href: '/categories' }],
};
