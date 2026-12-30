import { format, formatDistanceToNow } from 'date-fns';
import { enUS, id } from 'date-fns/locale';

export function formatRelativeTime(date: string | Date): string {
    const parsedDate = typeof date === 'string' ? new Date(date) : date;

    return formatDistanceToNow(parsedDate, {
        addSuffix: true,
        locale: enUS,
    });
}

export function formatDateTime(
    date: string | Date,
    pattern: string = 'dd MMM yyyy, HH:mm',
): string {
    const parsedDate = typeof date === 'string' ? new Date(date) : date;

    return format(parsedDate, pattern, { locale: id });
}
