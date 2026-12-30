<?php

namespace App\Support\Modules;

readonly class ModuleOptionDefinition
{
    public function __construct(
        public string $key,
        public string $label,
        public string $description,
        public bool $default = false,
    ) {}
}
