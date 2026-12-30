import { X } from 'lucide-react';
import { Button } from '@/components/ui/button';

export interface ActiveFilterChip {
    key: string;
    label: string;
    value: string;
    onRemove: () => void;
}

interface ActiveFilterChipsProps {
    chips: ActiveFilterChip[];
    onResetAll: () => void;
}

export function ActiveFilterChips({
    chips,
    onResetAll,
}: ActiveFilterChipsProps) {
    if (chips.length === 0) {
        return null;
    }

    return (
        <div className="flex flex-wrap items-center gap-2">
            {chips.map((chip) => (
                <span
                    key={chip.key}
                    className="inline-flex items-center gap-1 rounded-md border border-border bg-muted/60 py-1 pr-1 pl-2.5 text-xs text-foreground"
                >
                    <span className="text-muted-foreground">{chip.label}:</span>
                    <span className="font-medium capitalize">{chip.value}</span>
                    <button
                        type="button"
                        onClick={chip.onRemove}
                        aria-label={`Remove ${chip.label} filter`}
                        className="ml-0.5 inline-flex size-5 items-center justify-center rounded-sm text-muted-foreground transition-colors hover:bg-background hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
                    >
                        <X className="size-3" aria-hidden="true" />
                    </button>
                </span>
            ))}

            <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={onResetAll}
                className="h-7 px-2 text-xs text-muted-foreground hover:text-foreground"
            >
                Reset filters
            </Button>
        </div>
    );
}
