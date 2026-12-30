<?php

namespace App\Support\Modules;

readonly class MenuItemDefinition
{
    /**
     * @param  array<int, string>  $permissions
     */
    public function __construct(
        public string $group,
        public string $title,
        public string $href,
        public string $icon,
        public array $permissions = [],
        public ?string $module = null,
        public int $order = 100,
    ) {}
}
