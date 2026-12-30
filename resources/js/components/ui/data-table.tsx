import type { ColumnDef, SortingState } from '@tanstack/react-table';
import {
    flexRender,
    getCoreRowModel,
    getFilteredRowModel,
    getSortedRowModel,
    useReactTable,
} from '@tanstack/react-table';
import { Search, X } from 'lucide-react';
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@/components/ui/select';
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from '@/components/ui/table';

interface DataTableProps<TData, TValue> {
    columns: ColumnDef<TData, TValue>[];
    data: TData[];
    searchPlaceholder?: string;
    filtersBar?: React.ReactNode;
    activeFilters?: React.ReactNode;
    toolbar?: React.ReactNode;
    onSearch?: (value: string) => void;
    searchValue?: string;
    meta?: {
        current_page: number;
        last_page: number;
        from: number;
        to: number;
        total: number;
        per_page: number;
    };
    onPageChange?: (page: number) => void;
    onPerPageChange?: (perPage: number) => void;
}

export function DataTable<TData, TValue>({
    columns,
    data,
    searchPlaceholder,
    filtersBar,
    activeFilters,
    toolbar,
    onSearch,
    searchValue = '',
    meta,
    onPageChange,
    onPerPageChange,
}: DataTableProps<TData, TValue>) {
    const [sorting, setSorting] = useState<SortingState>([]);
    const [globalFilter, setGlobalFilter] = useState('');

    const table = useReactTable({
        data,
        columns,
        getCoreRowModel: getCoreRowModel(),
        getSortedRowModel: getSortedRowModel(),
        getFilteredRowModel: getFilteredRowModel(),
        onSortingChange: setSorting,
        onGlobalFilterChange: setGlobalFilter,
        state: { sorting, globalFilter: onSearch ? '' : globalFilter },
    });

    const activeSearch = onSearch ? searchValue : globalFilter;

    const handleSearchChange = (value: string) => {
        if (onSearch) {
            onSearch(value);
        } else {
            setGlobalFilter(value);
        }
    };

    const handleReset = () => {
        if (onSearch) {
            onSearch('');
        } else {
            setGlobalFilter('');
        }
    };

    const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
        if (e.key === 'Enter' && onSearch) {
            onSearch(searchValue);
        }
    };

    return (
        <div className="space-y-3 p-5">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex flex-1 flex-wrap items-center gap-2">
                    <div className="relative w-full sm:w-64 lg:w-72">
                        <Search
                            className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-muted-foreground"
                            aria-hidden="true"
                        />
                        <Input
                            placeholder={searchPlaceholder ?? 'Search…'}
                            value={activeSearch}
                            onChange={(event) =>
                                handleSearchChange(event.target.value)
                            }
                            onKeyDown={handleKeyDown}
                            className="h-9 pr-9 pl-9 text-base md:text-sm"
                        />
                        {activeSearch && (
                            <button
                                onClick={handleReset}
                                className="absolute top-1/2 right-2.5 -translate-y-1/2 rounded-sm p-0.5 text-muted-foreground transition-colors hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
                                type="button"
                                aria-label="Clear search"
                            >
                                <X className="h-3.5 w-3.5" aria-hidden="true" />
                            </button>
                        )}
                    </div>

                    {filtersBar}
                </div>

                {toolbar && (
                    <div className="flex shrink-0 items-center gap-2">
                        {toolbar}
                    </div>
                )}
            </div>

            {activeFilters}

            <div className="overflow-hidden rounded-md border border-border">
                <Table>
                    <TableHeader>
                        {table.getHeaderGroups().map((headerGroup) => (
                            <TableRow key={headerGroup.id}>
                                {headerGroup.headers.map((header) => (
                                    <TableHead
                                        key={header.id}
                                        className={
                                            (header.column.columnDef.meta as any)
                                                ?.className
                                        }
                                    >
                                        {header.isPlaceholder
                                            ? null
                                            : flexRender(
                                                  header.column.columnDef.header,
                                                  header.getContext(),
                                              )}
                                    </TableHead>
                                ))}
                            </TableRow>
                        ))}
                    </TableHeader>
                    <TableBody>
                        {table.getRowModel().rows?.length ? (
                            table.getRowModel().rows.map((row) => (
                                <TableRow
                                    key={row.id}
                                    data-state={
                                        row.getIsSelected() && 'selected'
                                    }
                                >
                                    {row.getVisibleCells().map((cell) => (
                                        <TableCell
                                            key={cell.id}
                                            className={
                                                (cell.column.columnDef.meta as any)
                                                    ?.className
                                            }
                                        >
                                            {flexRender(
                                                cell.column.columnDef.cell,
                                                cell.getContext(),
                                            )}
                                        </TableCell>
                                    ))}
                                </TableRow>
                            ))
                        ) : (
                            <TableRow>
                                <TableCell
                                    colSpan={columns.length}
                                    className="h-28 text-center text-muted-foreground"
                                >
                                    No matching records found. Try adjusting
                                    your search or filters.
                                </TableCell>
                            </TableRow>
                        )}
                    </TableBody>
                </Table>
            </div>

            <div className="flex flex-col gap-4 py-2 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex-1 text-sm font-medium text-muted-foreground tabular-nums">
                    {meta ? (
                        <>
                            Showing{' '}
                            <span className="text-foreground">
                                {meta.from ?? 0}
                            </span>{' '}
                            to{' '}
                            <span className="text-foreground">
                                {meta.to ?? 0}
                            </span>{' '}
                            of{' '}
                            <span className="text-foreground">
                                {meta.total}
                            </span>{' '}
                            entries
                        </>
                    ) : (
                        `Total ${data.length} entries`
                    )}
                </div>

                <div className="flex flex-wrap items-center gap-4 sm:gap-6">
                    {onPerPageChange && meta && (
                        <div className="flex items-center space-x-2">
                            <p className="text-sm font-medium">Rows per page</p>
                            <Select
                                value={meta.per_page.toString()}
                                onValueChange={(value) =>
                                    onPerPageChange(Number(value))
                                }
                            >
                                <SelectTrigger className="h-9 w-[72px]">
                                    <SelectValue
                                        placeholder={meta.per_page.toString()}
                                    />
                                </SelectTrigger>
                                <SelectContent side="top">
                                    {[10, 25, 50, 100].map((pageSize) => (
                                        <SelectItem
                                            key={pageSize}
                                            value={pageSize.toString()}
                                        >
                                            {pageSize}
                                        </SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                        </div>
                    )}

                    <div className="flex items-center space-x-2">
                        {meta ? (
                            <div className="flex items-center justify-center text-sm font-medium tabular-nums">
                                Page {meta.current_page} of {meta.last_page}
                            </div>
                        ) : null}

                        <div className="flex items-center space-x-2">
                            <Button
                                variant="outline"
                                className="min-h-10 px-3 sm:min-h-8"
                                onClick={() => {
                                    if (meta && onPageChange) {
                                        onPageChange(meta.current_page - 1);
                                    } else {
                                        table.previousPage();
                                    }
                                }}
                                disabled={
                                    meta
                                        ? meta.current_page === 1
                                        : !table.getCanPreviousPage()
                                }
                            >
                                <span className="sr-only">
                                    Go to previous page
                                </span>
                                Previous
                            </Button>
                            <Button
                                variant="outline"
                                className="min-h-10 px-3 sm:min-h-8"
                                onClick={() => {
                                    if (meta && onPageChange) {
                                        onPageChange(meta.current_page + 1);
                                    } else {
                                        table.nextPage();
                                    }
                                }}
                                disabled={
                                    meta
                                        ? meta.current_page === meta.last_page
                                        : !table.getCanNextPage()
                                }
                            >
                                <span className="sr-only">Go to next page</span>
                                Next
                            </Button>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}
