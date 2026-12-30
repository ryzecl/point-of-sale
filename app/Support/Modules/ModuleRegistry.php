<?php

namespace App\Support\Modules;

use App\Services\SettingService;
use App\Support\Modules\Contracts\HomePageHandler;
use Illuminate\Http\Request;

class ModuleRegistry
{
    /**
     * @var array<string, ModuleDefinition>
     */
    private array $modules = [];

    /**
     * @var array<int, HomePageHandler>
     */
    private array $homeHandlers = [];

    public function __construct(
        private readonly SettingService $settings,
    ) {}

    public function register(ModuleDefinition $module): void
    {
        $this->modules[$module->key] = $module;
    }

    public function registerHomeHandler(HomePageHandler $handler): void
    {
        $this->homeHandlers[] = $handler;
    }

    public function resolveHomeHandler(Request $request): ?HomePageHandler
    {
        foreach ($this->homeHandlers as $handler) {
            if ($this->isEnabled($handler->moduleKey()) && $handler->shouldHandle($request)) {
                return $handler;
            }
        }

        return null;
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

    public function getOptionBool(string $moduleKey, string $optionKey, bool $default = false): bool
    {
        return $this->settings->getBool("module.{$moduleKey}.{$optionKey}", $default);
    }

    public function setOption(string $moduleKey, string $optionKey, bool $value): void
    {
        if (! isset($this->modules[$moduleKey])) {
            return;
        }

        $this->settings->set('modules', "module.{$moduleKey}.{$optionKey}", $value);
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
     * @return array<int, array{key: string, name: string, description: string, category: string, enabled: bool, default_enabled: bool, locked: bool, dependencies: array<int, string>, impact: string, options: array<int, array{key: string, label: string, description: string, value: bool}>}>
     */
    public function toAdminArray(): array
    {
        $items = [];

        foreach ($this->modules as $key => $module) {
            $options = array_map(
                fn (ModuleOptionDefinition $option): array => [
                    'key' => $option->key,
                    'label' => $option->label,
                    'description' => $option->description,
                    'value' => $this->getOptionBool($key, $option->key, $option->default),
                ],
                $module->options,
            );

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
                'options' => $options,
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
     * @param  array<string, array<string, bool>>  $options
     */
    public function setMany(array $states, array $options = []): void
    {
        $values = [];

        foreach ($states as $key => $enabled) {
            if (! isset($this->modules[$key]) || $this->modules[$key]->locked) {
                continue;
            }

            $values["module.{$key}.enabled"] = (bool) $enabled;
        }

        foreach ($options as $moduleKey => $moduleOptions) {
            if (! isset($this->modules[$moduleKey]) || ! is_array($moduleOptions)) {
                continue;
            }

            $validOptionKeys = array_map(
                fn (ModuleOptionDefinition $option): string => $option->key,
                $this->modules[$moduleKey]->options,
            );

            foreach ($moduleOptions as $optionKey => $value) {
                if (! in_array($optionKey, $validOptionKeys, true)) {
                    continue;
                }

                $values["module.{$moduleKey}.{$optionKey}"] = (bool) $value;
            }
        }

        if ($values !== []) {
            $this->settings->setMany('modules', $values);
        }
    }
}
