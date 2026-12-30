import { cn } from '@/lib/utils';
import type { Category } from '@/types';

interface CategoryTabsProps {
    categories: Category[];
    selected?: string;
    onSelect: (category?: string) => void;
}

export function CategoryTabs({
    categories,
    selected,
    onSelect,
}: CategoryTabsProps) {
    return (
        <div
            role="group"
            aria-label="Menu categories"
            className="flex flex-wrap gap-2"
        >
            {[
                { id: '', name: 'All' },
                ...categories.map(({ id, cat_name }) => ({
                    id: String(id),
                    name: cat_name,
                })),
            ].map(({ id, name }) => {
                const active = id === (selected ?? '');

                return (
                    <button
                        key={id}
                        type="button"
                        aria-pressed={active}
                        onClick={() =>
                            onSelect(active ? undefined : id || undefined)
                        }
                        className={cn(
                            'min-h-11 rounded-md border px-3.5 text-sm font-medium capitalize transition-colors focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none',
                            active
                                ? 'border-primary bg-primary text-primary-foreground'
                                : 'border-border bg-card text-foreground hover:bg-muted',
                        )}
                    >
                        {name}
                    </button>
                );
            })}
        </div>
    );
}
