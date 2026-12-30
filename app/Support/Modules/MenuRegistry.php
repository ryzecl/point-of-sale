<?php

namespace App\Support\Modules;

use App\Models\User;

class MenuRegistry
{
    /**
     * @var array<int, string>
     */
    private const GROUP_ORDER = [
        'Overview',
        'Operations',
        'Channels',
        'Catalog',
        'Analytics',
        'Access Control',
        'System',
    ];

    /**
     * @var array<int, MenuItemDefinition>
     */
    private array $items = [];

    public function __construct(
        private readonly ModuleRegistry $modules,
    ) {}

    public function register(MenuItemDefinition $item): void
    {
        $this->items[] = $item;
    }

    /**
     * @return array<int, array{label: string, items: array<int, array{title: string, href: string, icon: string}>}>
     */
    public function forUser(?User $user): array
    {
        if (! $user) {
            return [];
        }

        $isSuperAdmin = $user->hasRole('super_admin');
        $grouped = [];

        foreach ($this->items as $item) {
            if ($item->module !== null && ! $this->modules->isEnabled($item->module)) {
                continue;
            }

            if (! $isSuperAdmin && $item->permissions !== []) {
                $allowed = false;

                foreach ($item->permissions as $permission) {
                    if ($user->can($permission)) {
                        $allowed = true;
                        break;
                    }
                }

                if (! $allowed) {
                    continue;
                }
            }

            $grouped[$item->group][] = $item;
        }

        $result = [];

        $groupKeys = array_unique([
            ...self::GROUP_ORDER,
            ...array_keys($grouped),
        ]);

        foreach ($groupKeys as $groupLabel) {
            if (empty($grouped[$groupLabel])) {
                continue;
            }

            $groupItems = $grouped[$groupLabel];
            usort($groupItems, fn (MenuItemDefinition $a, MenuItemDefinition $b): int => $a->order <=> $b->order);

            $result[] = [
                'label' => $groupLabel,
                'items' => array_map(
                    fn (MenuItemDefinition $item): array => [
                        'title' => $item->title,
                        'href' => $item->href,
                        'icon' => $item->icon,
                    ],
                    $groupItems,
                ),
            ];
        }

        return $result;
    }
}
