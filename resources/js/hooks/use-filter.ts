import { router } from '@inertiajs/react';
import { useCallback, useEffect, useState } from 'react';
import { useDebounce } from './use-debounce';

interface UseFilterOptions {
    routeName: string;
    initialFilters: Record<string, any>;
}

export function useFilter({ routeName, initialFilters }: UseFilterOptions) {
    const [search, setSearch] = useState(initialFilters.search || '');
    const debouncedSearch = useDebounce(search, 500);

    const applyFilters = useCallback(
        (newFilters: Record<string, any>) => {
            router.get(
                routeName,
                { ...initialFilters, ...newFilters, page: 1 },
                { preserveState: true, replace: true },
            );
        },
        [routeName, initialFilters],
    );

    useEffect(() => {
        if (debouncedSearch !== (initialFilters.search || '')) {
            applyFilters({ search: debouncedSearch });
        }
    }, [debouncedSearch, applyFilters, initialFilters.search]);

    const handleReset = () => {
        setSearch('');
        router.get(routeName, {}, { replace: true });
    };

    return {
        search,
        setSearch,
        handleReset,
        applyFilters,
    };
}
