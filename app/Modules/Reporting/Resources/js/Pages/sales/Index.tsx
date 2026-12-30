import { Head, router } from '@inertiajs/react';
import { Download, FileText } from 'lucide-react';
import ReportDataTable from './components/ReportDataTable';
import ReportFilter from './components/ReportFilter';
import SummaryCards from './components/SummaryCards';

interface Props {
    filters: {
        start_date: string;
        end_date: string;
        payment_method: string | null;
    };
    summary: {
        totalRevenue: number;
        totalTransactions: number;
        totalDiscount: number;
        averageTransaction: number;
    };
    orders: any;
}

export default function Index({ filters, summary, orders }: Props) {
    const applyFilters = (newParams: any) => {
        router.get('/reports/sales', newParams, {
            preserveState: true,
            preserveScroll: true,
            replace: true,
        });
    };

    const normalizedFilters = {
        start_date: filters.start_date || '',
        end_date: filters.end_date || '',
        payment_method: filters.payment_method || '',
    };

    const exportParams = new URLSearchParams();

    Object.entries(normalizedFilters).forEach(([key, value]) => {
        if (value) {
            exportParams.set(key, value);
        }
    });

    const filterKey = `${normalizedFilters.start_date}|${normalizedFilters.end_date}|${normalizedFilters.payment_method}`;

    return (
        <>
            <Head title="Sales Report" />

            <div className="flex flex-col gap-6 p-6">
                <div className="flex flex-col gap-2 md:flex-row md:items-center md:justify-between">
                    <div className="flex items-center gap-2">
                        <div className="rounded-lg bg-primary/10 p-2 text-primary">
                            <FileText className="size-6" />
                        </div>
                        <div>
                            <h1 className="text-2xl font-bold tracking-tight">
                                Sales Report
                            </h1>
                            <p className="text-sm text-muted-foreground">
                                Monitor and analyze your business performance
                            </p>
                        </div>
                    </div>

                    <a
                        href={`/reports/export-sales?${exportParams.toString()}`}
                        className="inline-flex items-center gap-2 rounded-md border border-input bg-background px-4 py-2 text-sm font-medium shadow-sm transition-colors hover:bg-accent hover:text-accent-foreground"
                    >
                        <Download className="size-4" /> Export to Excel
                    </a>
                </div>

                <ReportFilter
                    key={filterKey}
                    params={normalizedFilters}
                    onChange={applyFilters}
                />

                <SummaryCards summary={summary} />

                <div className="space-y-4">
                    <h2 className="text-lg font-semibold tracking-tight">
                        Transaction History
                    </h2>
                    <ReportDataTable orders={orders} />
                </div>
            </div>
        </>
    );
}

Index.layout = {
    breadcrumbs: [{ title: 'Sales Report', href: '/reports/sales/' }],
};
