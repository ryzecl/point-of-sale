export function getOrderStatusBadgeClass(status: string): string {
    switch (status.toLowerCase()) {
        case 'settlement':
            return 'border border-emerald-200 bg-emerald-100 text-emerald-800 dark:border-emerald-800/60 dark:bg-emerald-950/60 dark:text-emerald-300';
        case 'pending':
            return 'border border-amber-200 bg-amber-100 text-amber-900 dark:border-amber-800/60 dark:bg-amber-950/60 dark:text-amber-300';
        case 'cooked':
            return 'border border-indigo-200 bg-indigo-100 text-indigo-800 dark:border-indigo-800/60 dark:bg-indigo-950/60 dark:text-indigo-300';
        case 'served':
            return 'border border-blue-200 bg-blue-100 text-blue-800 dark:border-blue-800/60 dark:bg-blue-950/60 dark:text-blue-300';
        case 'cancel':
        case 'expire':
            return 'border border-red-200 bg-red-100 text-red-800 dark:border-red-800/60 dark:bg-red-950/60 dark:text-red-300';
        default:
            return 'border border-border bg-secondary text-secondary-foreground';
    }
}

export function getStockBadgeClass(stock: number, minStock: number): string {
    if (stock <= 0) {
        return 'border border-red-200 bg-red-100 text-red-800 dark:border-red-800/60 dark:bg-red-950/60 dark:text-red-300';
    }

    if (stock <= minStock) {
        return 'border border-amber-200 bg-amber-100 text-amber-900 dark:border-amber-800/60 dark:bg-amber-950/60 dark:text-amber-300';
    }

    return 'border border-emerald-200 bg-emerald-100 text-emerald-800 dark:border-emerald-800/60 dark:bg-emerald-950/60 dark:text-emerald-300';
}

export function getActiveBadgeClass(isActive: boolean): string {
    return isActive
        ? 'border border-emerald-200 bg-emerald-100 text-emerald-800 dark:border-emerald-800/60 dark:bg-emerald-950/60 dark:text-emerald-300'
        : 'border border-red-200 bg-red-100 text-red-800 dark:border-red-800/60 dark:bg-red-950/60 dark:text-red-300';
}
