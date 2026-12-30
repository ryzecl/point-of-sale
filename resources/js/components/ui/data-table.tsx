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

    const handleSearchSubmit = () => {
        if (onSearch) {
            onSearch(searchValue);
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
        if (e.key === 'Enter') {
            handleSearchSubmit();
        }
    };

    return (
        <div className="p-5">
            <div className="flex flex-col items-start justify-between gap-4 py-4 sm:flex-row sm:items-center">
                <div className="flex w-full max-w-sm items-center space-x-2">
                    <div className="relative flex-1">
                        <Input
                            placeholder={searchPlaceholder ?? 'Search...'}
                            value={activeSearch}
                            onChange={(event) =>
                                handleSearchChange(event.target.value)
                            }
                            onKeyDown={handleKeyDown}
                            className="pr-10"
                        />
                        {activeSearch && (
                            <button
                                onClick={handleReset}
                                className="absolute top-1/2 right-3 -translate-y-1/2 text-muted-foreground transition-colors hover:text-foreground"
                                type="button"
                            >
                                <X className="h-4 w-4" />
                                <span className="sr-only">Reset search</span>
                            </button>
                        )}
                    </div>
                    <Button
                        onClick={handleSearchSubmit}
                        className="shrink-0 gap-2"
                        type="button"
                    >
                        <Search className="h-4 w-4" />
                        Search
                    </Button>
                </div>

                {toolbar && (
                    <div className="flex w-full items-center gap-2 overflow-x-auto pb-1 sm:w-auto sm:pb-0">
                        {toolbar}
                    </div>
                )}
            </div>

            <div className="overflow-hidden rounded-md border">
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

            <div className="flex flex-col gap-4 py-4 sm:flex-row sm:items-center sm:justify-between">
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
