import { useCallback, useEffect, useState } from 'react';
import type { ChartDataResponse, PeriodType } from '@/types/chart';

export function useDashboardChart() {
    const [data, setData] = useState<ChartDataResponse | null>(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [period, setPeriod] = useState<PeriodType>('daily');
    const [date, setDate] = useState(
        () => new Date().toISOString().split('T')[0],
    );
    const [refreshKey, setRefreshKey] = useState(0);

    const handlePeriodChange = useCallback((nextPeriod: PeriodType) => {
        setLoading(true);
        setError(null);
        setPeriod(nextPeriod);
    }, []);

    const handleDateChange = useCallback((nextDate: string) => {
        setLoading(true);
        setError(null);
        setDate(nextDate);
    }, []);

    const refetch = useCallback(() => {
        setLoading(true);
        setError(null);
        setRefreshKey((k) => k + 1);
    }, []);

    useEffect(() => {
        const controller = new AbortController();

        const loadChartData = async () => {
            try {
                const params = new URLSearchParams({ period, date });
                const res = await fetch(`/dashboard/chart-data?${params}`, {
                    signal: controller.signal,
                });

                if (!res.ok) {
                    throw new Error(`HTTP ${res.status}`);
                }

                const json: ChartDataResponse = await res.json();
                setData(json);
                setError(null);
            } catch (err: any) {
                if (err?.name !== 'AbortError') {
                    console.error('Chart data fetch error:', err);
                    setError(
                        'Failed to load dashboard analytics. Check your connection and try again.',
                    );
                }
            } finally {
                if (!controller.signal.aborted) {
                    setLoading(false);
                }
            }
        };

        void loadChartData();

        return () => controller.abort();
    }, [period, date, refreshKey]);

    return {
        data,
        loading,
        error,
        period,
        setPeriod: handlePeriodChange,
        date,
        setDate: handleDateChange,
        refetch,
    };
}
