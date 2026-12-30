import { useForm } from '@inertiajs/react';
import { Loader2, Lock, Save } from 'lucide-react';
import type { FormEvent } from 'react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
    Card,
    CardContent,
    CardDescription,
    CardFooter,
    CardHeader,
    CardTitle,
} from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import type { ModuleAdminItem } from '@/types';

interface ModulesSettingsFormProps {
    initialModules: ModuleAdminItem[];
}

const CATEGORY_LABELS: Record<string, string> = {
    core: 'Core Platform',
    operations: 'Operations & Workflow',
    channels: 'Sales Channels',
    analytics: 'Analytics & Reporting',
};

const CATEGORY_ORDER = ['core', 'operations', 'channels', 'analytics'];

export default function ModulesSettingsForm({
    initialModules,
}: ModulesSettingsFormProps) {
    const initialState: Record<string, boolean> = {};
    const initialOptions: Record<string, Record<string, boolean>> = {};

    for (const mod of initialModules) {
        initialState[mod.key] = mod.enabled;

        if (mod.options && mod.options.length > 0) {
            initialOptions[mod.key] = {};

            for (const option of mod.options) {
                initialOptions[mod.key][option.key] = option.value;
            }
        }
    }

    const { data, setData, put, processing } = useForm<{
        modules: Record<string, boolean>;
        options: Record<string, Record<string, boolean>>;
    }>({
        modules: initialState,
        options: initialOptions,
    });

    const handleToggle = (key: string, checked: boolean) => {
        setData('modules', {
            ...data.modules,
            [key]: checked,
        });
    };

    const handleOptionToggle = (
        moduleKey: string,
        optionKey: string,
        checked: boolean,
    ) => {
        setData('options', {
            ...data.options,
            [moduleKey]: {
                ...(data.options[moduleKey] ?? {}),
                [optionKey]: checked,
            },
        });
    };

    const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();

        put('/app-settings/modules', {
            preserveScroll: true,
        });
    };

    const groupedCategories = Array.from(
        new Set([
            ...CATEGORY_ORDER,
            ...initialModules.map((mod) => mod.category),
        ]),
    )
        .map((category) => ({
            category,
            label: CATEGORY_LABELS[category] ?? category,
            items: initialModules.filter((mod) => mod.category === category),
        }))
        .filter((group) => group.items.length > 0);

    return (
        <form onSubmit={handleSubmit} className="max-w-4xl space-y-6">
            <Card className="surface-ring border border-border bg-card">
                <CardHeader>
                    <CardTitle>Feature Modules</CardTitle>
                    <CardDescription>
                        Super Admin only. Turn optional features on or off at
                        runtime. Disabled modules hide their sidebar links and
                        return 404 on protected and public routes.
                    </CardDescription>
                </CardHeader>
                <CardContent className="space-y-6">
                    {groupedCategories.map((group) => (
                        <div key={group.category} className="space-y-3">
                            <h3 className="text-xs font-semibold tracking-wider text-muted-foreground uppercase">
                                {group.label}
                            </h3>
                            <div className="divide-y divide-border rounded-lg border border-border bg-background">
                                {group.items.map((mod) => {
                                    const isEnabled =
                                        mod.locked ||
                                        Boolean(data.modules[mod.key]);
                                    const modOptions = mod.options ?? [];

                                    return (
                                        <div key={mod.key} className="p-4">
                                            <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                                                <div className="min-w-0 space-y-1">
                                                    <div className="flex flex-wrap items-center gap-2">
                                                        <span className="font-heading text-sm font-semibold text-foreground">
                                                            {mod.name}
                                                        </span>
                                                        {mod.locked ? (
                                                            <Badge
                                                                variant="secondary"
                                                                className="gap-1 font-mono text-[10px]"
                                                            >
                                                                <Lock
                                                                    className="size-3"
                                                                    aria-hidden="true"
                                                                />
                                                                Required
                                                            </Badge>
                                                        ) : (
                                                            <Badge
                                                                className={
                                                                    isEnabled
                                                                        ? 'border border-emerald-200 bg-emerald-100 font-mono text-[10px] text-emerald-800 dark:border-emerald-800/60 dark:bg-emerald-950/60 dark:text-emerald-300'
                                                                        : 'border border-border bg-zinc-100 font-mono text-[10px] text-zinc-700 dark:bg-zinc-800 dark:text-zinc-300'
                                                                }
                                                            >
                                                                {isEnabled
                                                                    ? 'Active'
                                                                    : 'Disabled'}
                                                            </Badge>
                                                        )}
                                                    </div>
                                                    <p className="text-sm leading-5 text-muted-foreground">
                                                        {mod.description}
                                                    </p>
                                                    {mod.impact && (
                                                        <p className="text-xs text-zinc-600 dark:text-zinc-300">
                                                            {mod.impact}
                                                        </p>
                                                    )}
                                                </div>
                                                <div className="flex shrink-0 items-center gap-3">
                                                    <Switch
                                                        id={`module-${mod.key}`}
                                                        checked={isEnabled}
                                                        disabled={mod.locked}
                                                        aria-label={`Toggle ${mod.name}`}
                                                        onCheckedChange={(
                                                            checked,
                                                        ) =>
                                                            handleToggle(
                                                                mod.key,
                                                                checked,
                                                            )
                                                        }
                                                    />
                                                </div>
                                            </div>

                                            {isEnabled &&
                                                modOptions.length > 0 && (
                                                    <div className="mt-4 space-y-3 rounded-lg border border-border bg-muted/40 p-3.5">
                                                        {modOptions.map(
                                                            (option) => {
                                                                const optionChecked =
                                                                    Boolean(
                                                                        data
                                                                            .options[
                                                                            mod
                                                                                .key
                                                                        ]?.[
                                                                            option
                                                                                .key
                                                                        ],
                                                                    );
                                                                const optionId = `module-${mod.key}-${option.key}`;

                                                                return (
                                                                    <div
                                                                        key={
                                                                            option.key
                                                                        }
                                                                        className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between"
                                                                    >
                                                                        <div className="min-w-0 space-y-0.5">
                                                                            <Label
                                                                                htmlFor={
                                                                                    optionId
                                                                                }
                                                                                className="text-xs font-semibold text-foreground"
                                                                            >
                                                                                {
                                                                                    option.label
                                                                                }
                                                                            </Label>
                                                                            <p className="text-xs text-zinc-600 dark:text-zinc-300">
                                                                                {
                                                                                    option.description
                                                                                }
                                                                            </p>
                                                                        </div>
                                                                        <Switch
                                                                            id={
                                                                                optionId
                                                                            }
                                                                            checked={
                                                                                optionChecked
                                                                            }
                                                                            onCheckedChange={(
                                                                                checked,
                                                                            ) =>
                                                                                handleOptionToggle(
                                                                                    mod.key,
                                                                                    option.key,
                                                                                    checked,
                                                                                )
                                                                            }
                                                                        />
                                                                    </div>
                                                                );
                                                            },
                                                        )}
                                                    </div>
                                                )}
                                        </div>
                                    );
                                })}
                            </div>
                        </div>
                    ))}
                </CardContent>
                <CardFooter className="border-t border-border pt-4">
                    <Button
                        type="submit"
                        disabled={processing}
                        className="min-h-11 gap-2"
                    >
                        {processing ? (
                            <Loader2
                                className="size-4 animate-spin"
                                aria-hidden="true"
                            />
                        ) : (
                            <Save className="size-4" aria-hidden="true" />
                        )}
                        {processing
                            ? 'Saving Modules…'
                            : 'Save Module Checklist'}
                    </Button>
                </CardFooter>
            </Card>
        </form>
    );
}
