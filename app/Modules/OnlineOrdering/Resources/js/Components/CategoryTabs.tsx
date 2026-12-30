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
            aria-label="Kategori menu"
            className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 sm:mx-0 sm:flex-wrap sm:overflow-visible sm:px-0"
        >
            {[
                { id: '', name: 'Semua' },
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
                            'min-h-11 shrink-0 rounded-full px-5 text-sm font-medium capitalize transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--sq-blue)] motion-reduce:transition-none',
                            active
                                ? 'bg-[var(--sq-ink)] text-[var(--sq-canvas)]'
                                : 'border border-[var(--sq-control-border)] bg-[var(--sq-canvas)] text-[var(--sq-ink)] hover:border-[var(--sq-ink)]',
                        )}
                    >
                        {name}
                    </button>
                );
            })}
        </div>
    );
}
