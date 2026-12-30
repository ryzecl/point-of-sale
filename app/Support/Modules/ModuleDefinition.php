<?php

namespace App\Support\Modules;

readonly class ModuleDefinition
{
    /**
     * @param  array<int, string>  $dependencies
     * @param  array<int, ModuleOptionDefinition>  $options
     */
    public function __construct(
        public string $key,
        public string $name,
        public string $description,
        public string $category = 'operations',
        public bool $defaultEnabled = true,
        public bool $locked = false,
        public array $dependencies = [],
        public string $impact = '',
        public array $options = [],
    ) {}
}
