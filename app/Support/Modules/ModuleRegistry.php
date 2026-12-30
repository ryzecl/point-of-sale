<?php

namespace App\Support\Modules;

use App\Contracts\AppSettingsStore;
use App\Support\Modules\Contracts\HomePageHandler;
use App\Support\Modules\Contracts\HomePagePropsProvider;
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

    /**
     * @var array<int, HomePagePropsProvider>
     */
    private array $homePropsProviders = [];

    /**
     * @var array<string, string>
     */
    private array $inertiaNamespaces = [];

    public function __construct(
        private readonly AppSettingsStore $settings,
    ) {}

    public function register(ModuleDefinition $module): void
    {
        $this->modules[$module->key] = $module;
    }

    public function registerInertiaNamespace(string $namespace, string $directory): void
    {
        $resolved = realpath($directory);
        $this->inertiaNamespaces[$namespace] = $resolved !== false ? $resolved : $directory;
    }

    /**
     * @return array<string, string>
     */
    public function inertiaNamespaces(): array
    {
        return $this->inertiaNamespaces;
    }

    public function resolveVitePageEntry(string $component): string
    {
        if (! str_contains($component, '::')) {
            return "resources/js/pages/{$component}.tsx";
        }

        [$namespace, $pagePath] = explode('::', $component, 2);
        $directory = $this->inertiaNamespaces[$namespace] ?? null;

        if ($directory === null) {
            return "app/Modules/{$namespace}/Resources/js/Pages/{$pagePath}.tsx";
        }

        $basePath = realpath(base_path()) ?: base_path();
        $normalizedBase = rtrim(str_replace('\\', '/', $basePath), '/');
        $normalizedDir = rtrim(str_replace('\\', '/', $directory), '/');

        if (str_starts_with(strtolower($normalizedDir), strtolower($normalizedBase).'/')) {
            $relativeDir = substr($normalizedDir, strlen($normalizedBase) + 1);

            return "{$relativeDir}/{$pagePath}.tsx";
        }

        return "app/Modules/{$namespace}/Resources/js/Pages/{$pagePath}.tsx";
    }

    public function registerHomeHandler(HomePageHandler $handler): void
    {
        $this->homeHandlers[] = $handler;
    }

    public function registerHomePropsProvider(HomePagePropsProvider $provider): void
    {
        $this->homePropsProviders[] = $provider;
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
     * @return array<string, mixed>
     */
    public function resolveHomePageProps(Request $request): array
    {
        $props = [];

        foreach ($this->homePropsProviders as $provider) {
            if (! $this->isEnabled($provider->moduleKey())) {
                continue;
            }

            $props = [...$props, ...$provider->homePageProps($request)];
        }

        return $props;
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
