<?php

namespace App\Support\Modules;

use App\Services\SettingService;

class ModuleRegistry
{
    /**
     * @var array<string, ModuleDefinition>
     */
    private array $modules = [];

    public function __construct(
        private readonly SettingService $settings,
    ) {}

    public function register(ModuleDefinition $module): void
    {
        $this->modules[$module->key] = $module;
    }

    /**
     * @return array<string, ModuleDefinition>
     */
    public function all(): array
    {
        return $this->modules;
    }

    public function has(string $key): bool
    {
        return array_key_exists($key, $this->modules);
    }

    public function isEnabled(string $key): bool
    {
        if (! isset($this->modules[$key])) {
            return false;
        }

        $module = $this->modules[$key];

        if ($module->locked) {
            return true;
        }

        foreach ($module->dependencies as $dependency) {
            if (! $this->isEnabled($dependency)) {
                return false;
            }
        }

        return $this->settings->getBool("module.{$key}.enabled", $module->defaultEnabled);
    }

    /**
     * @return array<string, bool>
     */
    public function getEnabledMap(): array
    {
        $map = [];

        foreach ($this->modules as $key => $module) {
            $map[$key] = $this->isEnabled($key);
        }

        return $map;
    }

    /**
     * @return array<int, array{key: string, name: string, description: string, category: string, enabled: bool, default_enabled: bool, locked: bool, dependencies: array<int, string>, impact: string}>
     */
    public function toAdminArray(): array
    {
        $items = [];

        foreach ($this->modules as $key => $module) {
            $items[] = [
                'key' => $module->key,
                'name' => $module->name,
                'description' => $module->description,
                'category' => $module->category,
                'enabled' => $this->isEnabled($key),
                'default_enabled' => $module->defaultEnabled,
                'locked' => $module->locked,
                'dependencies' => $module->dependencies,
                'impact' => $module->impact,
            ];
        }

        return $items;
    }

    public function setEnabled(string $key, bool $enabled): void
    {
        if (! isset($this->modules[$key]) || $this->modules[$key]->locked) {
            return;
        }

        $this->settings->set('modules', "module.{$key}.enabled", $enabled);
    }

    /**
     * @param  array<string, bool>  $states
     */
    public function setMany(array $states): void
    {
        $values = [];

        foreach ($states as $key => $enabled) {
            if (! isset($this->modules[$key]) || $this->modules[$key]->locked) {
                continue;
            }

            $values["module.{$key}.enabled"] = (bool) $enabled;
        }

        if ($values !== []) {
            $this->settings->setMany('modules', $values);
        }
    }
}
