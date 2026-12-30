import { CreditCard, DollarSign, Percent, TrendingUp } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { formatCurrency } from '@/lib/format-utils';

interface SummaryData {
    totalRevenue: number;
    totalTransactions: number;
    totalDiscount: number;
    averageTransaction: number;
}

interface SummaryCardsProps {
    summary: SummaryData;
}

export default function SummaryCards({ summary }: SummaryCardsProps) {
    const cards = [
        {
            title: 'Total Revenue',
            value: formatCurrency(summary.totalRevenue),
            icon: DollarSign,
        },
        {
            title: 'Transactions',
            value: summary.totalTransactions.toLocaleString('id-ID'),
            icon: TrendingUp,
        },
        {
            title: 'Total Discount',
            value: formatCurrency(summary.totalDiscount),
            icon: Percent,
        },
        {
            title: 'Avg. Transaction',
            value: formatCurrency(summary.averageTransaction),
            icon: CreditCard,
        },
    ];

    return (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {cards.map((card) => (
                <Card
                    key={card.title}
                    className="surface-ring border border-border bg-card"
                >
                    <CardHeader className="flex flex-row items-center justify-between pb-2">
                        <CardTitle className="text-sm font-medium text-muted-foreground">
                            {card.title}
                        </CardTitle>
                        <div className="rounded-md border border-border bg-muted p-2 text-foreground">
                            <card.icon className="size-4" aria-hidden="true" />
                        </div>
                    </CardHeader>
                    <CardContent>
                        <div className="text-2xl font-bold tracking-tight tabular-nums">
                            {card.value}
                        </div>
                    </CardContent>
                </Card>
            ))}
        </div>
    );
}
