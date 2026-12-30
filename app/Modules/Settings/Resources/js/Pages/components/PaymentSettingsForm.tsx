import { router, useForm, usePage } from '@inertiajs/react';
import {
    AlertCircle,
    CheckCircle2,
    Copy,
    Eye,
    EyeOff,
    Loader2,
    PlugZap,
    Save,
    Trash2,
} from 'lucide-react';
import type { FormEvent } from 'react';
import { useState } from 'react';
import { toast } from 'sonner';
import InputError from '@/components/input-error';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
    Card,
    CardContent,
    CardDescription,
    CardHeader,
    CardTitle,
} from '@/components/ui/card';
import { Checkbox } from '@/components/ui/checkbox';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Textarea } from '@/components/ui/textarea';
import type {
    AdminPaymentSettings,
    AvailablePaymentProvider,
    PaymentTestResult,
} from '@/types';

interface PaymentSettingsFormProps {
    initialSettings: AdminPaymentSettings;
    availableProviders: AvailablePaymentProvider[];
}

export default function PaymentSettingsForm({
    initialSettings,
    availableProviders,
}: PaymentSettingsFormProps) {
    const [showServerKey, setShowServerKey] = useState(false);
    const [showSignatureKey, setShowSignatureKey] = useState(false);
    const [isTesting, setIsTesting] = useState(false);

    const { flash } = usePage<{
        flash?: { paymentTestResult?: PaymentTestResult };
    }>().props;
    const testResult = flash?.paymentTestResult;

    const { data, setData, post, processing, errors } = useForm<{
        cash_enabled: boolean;
        non_cash_enabled: boolean;
        active_provider: string;
        midtrans_is_production: boolean;
        midtrans_client_key: string;
        midtrans_server_key: string;
        midtrans_signature_key: string;
        midtrans_snap_url: string;
        clear_midtrans_server_key: boolean;
        clear_midtrans_signature_key: boolean;
        manual_qris_label: string;
        manual_qris_instructions: string;
        manual_qris_image: File | null;
        remove_manual_qris_image: boolean;
    }>({
        cash_enabled: initialSettings.cash_enabled,
        non_cash_enabled: initialSettings.non_cash_enabled,
        active_provider: initialSettings.active_provider,
        midtrans_is_production: initialSettings.midtrans.is_production,
        midtrans_client_key: initialSettings.midtrans.client_key,
        midtrans_server_key: '',
        midtrans_signature_key: '',
        midtrans_snap_url: initialSettings.midtrans.snap_url,
        clear_midtrans_server_key: false,
        clear_midtrans_signature_key: false,
        manual_qris_label: initialSettings.manual_qris.label,
        manual_qris_instructions: initialSettings.manual_qris.instructions,
        manual_qris_image: null,
        remove_manual_qris_image: false,
    });

    const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();

        post('/app-settings/payment', {
            forceFormData: true,
            preserveScroll: true,
            onSuccess: () => {
                setData('midtrans_server_key', '');
                setData('midtrans_signature_key', '');
                setData('clear_midtrans_server_key', false);
                setData('clear_midtrans_signature_key', false);
                setData('manual_qris_image', null);
                setData('remove_manual_qris_image', false);
            },
        });
    };

    const handleTestConnection = () => {
        setIsTesting(true);

        router.post(
            '/app-settings/payment/test',
            {},
            {
                preserveScroll: true,
                onFinish: () => setIsTesting(false),
            },
        );
    };

    const handleCopy = async (value: string, label: string) => {
        try {
            await navigator.clipboard.writeText(value);
            toast.success(`${label} copied to clipboard.`);
        } catch {
            toast.error('Failed to copy URL.');
        }
    };

    const selectedProvider = availableProviders.find(
        (provider) => provider.key === data.active_provider,
    );

    const sourceBadgeText =
        initialSettings.midtrans.server_key_source === 'database'
            ? 'Encrypted in DB'
            : initialSettings.midtrans.server_key_source === 'env'
              ? 'Using .env fallback'
              : 'Not configured';

    return (
        <form onSubmit={handleSubmit} className="max-w-4xl space-y-6">
            <Card className="border border-border bg-card surface-ring">
                <CardHeader>
                    <CardTitle>Payment Methods &amp; Active Gateway</CardTitle>
                    <CardDescription>
                        Super Admin only. Select which methods cashiers can use
                        and which driver processes non-cash orders.
                    </CardDescription>
                </CardHeader>
                <CardContent className="space-y-6">
                    <div className="grid gap-4 sm:grid-cols-2">
                        <div className="flex items-center justify-between gap-4 rounded-lg border border-border bg-muted/40 p-4">
                            <div>
                                <Label htmlFor="cash-enabled">
                                    Cash Payment
                                </Label>
                                <p className="text-xs text-zinc-600 dark:text-zinc-300">
                                    Immediate settlement with change tracking.
                                </p>
                            </div>
                            <Switch
                                id="cash-enabled"
                                checked={data.cash_enabled}
                                onCheckedChange={(checked) =>
                                    setData('cash_enabled', checked)
                                }
                            />
                        </div>

                        <div className="flex items-center justify-between gap-4 rounded-lg border border-border bg-muted/40 p-4">
                            <div>
                                <Label htmlFor="non-cash-enabled">
                                    Non-Cash / Gateway
                                </Label>
                                <p className="text-xs text-zinc-600 dark:text-zinc-300">
                                    QRIS, e-wallets, virtual accounts, or cards.
                                </p>
                            </div>
                            <Switch
                                id="non-cash-enabled"
                                checked={data.non_cash_enabled}
                                onCheckedChange={(checked) =>
                                    setData('non_cash_enabled', checked)
                                }
                            />
                        </div>
                    </div>
                    <InputError message={errors.cash_enabled} />

                    {data.non_cash_enabled ? (
                        <div className="space-y-3">
                            <Label>Active Non-Cash Driver</Label>
                            <div className="grid gap-3 sm:grid-cols-2">
                                {availableProviders.map((provider) => {
                                    const isSelected =
                                        data.active_provider === provider.key;

                                    return (
                                        <button
                                            key={provider.key}
                                            type="button"
                                            aria-pressed={isSelected}
                                            onClick={() =>
                                                setData(
                                                    'active_provider',
                                                    provider.key,
                                                )
                                            }
                                            className={`flex min-h-24 flex-col items-start gap-1.5 rounded-lg border p-4 text-left transition-colors focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none motion-reduce:transition-none ${
                                                isSelected
                                                    ? 'border-primary bg-primary/5'
                                                    : 'border-border bg-background hover:bg-muted/50'
                                            }`}
                                        >
                                            <div className="flex w-full items-center justify-between gap-2">
                                                <span className="font-heading text-sm font-semibold text-foreground">
                                                    {provider.label}
                                                </span>
                                                <Badge
                                                    className={
                                                        provider.configured
                                                            ? 'border border-emerald-200 bg-emerald-100 text-emerald-800 dark:border-emerald-800/60 dark:bg-emerald-950/60 dark:text-emerald-300'
                                                            : 'border border-amber-200 bg-amber-100 text-amber-900 dark:border-amber-800/60 dark:bg-amber-950/60 dark:text-amber-300'
                                                    }
                                                >
                                                    {provider.configured
                                                        ? 'Ready'
                                                        : 'Needs Keys'}
                                                </Badge>
                                            </div>
                                            <p className="text-xs leading-5 text-muted-foreground">
                                                {provider.description}
                                            </p>
                                        </button>
                                    );
                                })}
                            </div>
                            <p className="text-xs text-muted-foreground">
                                Additional drivers (such as Xendit or Stripe)
                                can be registered through{' '}
                                <code className="font-mono">
                                    PaymentGatewayManager::extend()
                                </code>{' '}
                                without changing order logic.
                            </p>
                            <InputError message={errors.active_provider} />
                        </div>
                    ) : (
                        <div className="rounded-lg border border-dashed border-border bg-muted/40 p-4 text-xs text-zinc-600 dark:text-zinc-300">
                            Non-cash payments are disabled. Turn on Non-Cash /
                            Gateway to configure Midtrans Snap or Manual QRIS.
                        </div>
                    )}
                </CardContent>
            </Card>

            {data.non_cash_enabled && data.active_provider === 'midtrans' && (
                <Card className="border border-border bg-card surface-ring">
                    <CardHeader>
                        <div className="flex flex-wrap items-center justify-between gap-2">
                            <div>
                                <CardTitle>
                                    Midtrans Snap Configuration
                                </CardTitle>
                                <CardDescription>
                                    Stored encrypted in the database. Leave
                                    Server Key blank to keep the current value
                                    or fall back to{' '}
                                    <code className="font-mono">.env</code>.
                                </CardDescription>
                            </div>
                            <Badge
                                variant="outline"
                                className="font-mono text-xs"
                            >
                                {sourceBadgeText}
                            </Badge>
                        </div>
                    </CardHeader>
                    <CardContent className="space-y-5">
                        <div className="flex items-center justify-between gap-4 rounded-lg border border-border bg-muted/40 p-4">
                            <div>
                                <Label htmlFor="midtrans-production">
                                    Production Mode
                                </Label>
                                <p className="text-xs text-zinc-600 dark:text-zinc-300">
                                    Off uses Sandbox endpoints. On uses live
                                    Midtrans production APIs.
                                </p>
                            </div>
                            <Switch
                                id="midtrans-production"
                                checked={data.midtrans_is_production}
                                onCheckedChange={(checked) => {
                                    setData('midtrans_is_production', checked);
                                    setData(
                                        'midtrans_snap_url',
                                        checked
                                            ? 'https://app.midtrans.com/snap/snap.js'
                                            : 'https://app.sandbox.midtrans.com/snap/snap.js',
                                    );
                                }}
                            />
                        </div>

                        <div className="grid gap-4 sm:grid-cols-2">
                            <div className="space-y-2">
                                <Label htmlFor="midtrans-client-key">
                                    Client Key (Public)
                                </Label>
                                <Input
                                    id="midtrans-client-key"
                                    value={data.midtrans_client_key}
                                    onChange={(e) =>
                                        setData(
                                            'midtrans_client_key',
                                            e.target.value,
                                        )
                                    }
                                    placeholder="SB-Mid-client-..."
                                    className="h-11 font-mono text-base md:text-sm"
                                    autoComplete="off"
                                />
                                <InputError
                                    message={errors.midtrans_client_key}
                                />
                            </div>

                            <div className="space-y-2">
                                <Label htmlFor="midtrans-server-key">
                                    Server Key (Secret)
                                </Label>
                                <div className="relative">
                                    <Input
                                        id="midtrans-server-key"
                                        type={
                                            showServerKey ? 'text' : 'password'
                                        }
                                        value={data.midtrans_server_key}
                                        onChange={(e) =>
                                            setData(
                                                'midtrans_server_key',
                                                e.target.value,
                                            )
                                        }
                                        placeholder={
                                            initialSettings.midtrans
                                                .server_key_masked ??
                                            'SB-Mid-server-...'
                                        }
                                        className="h-11 pr-11 font-mono text-base md:text-sm"
                                        autoComplete="new-password"
                                        disabled={
                                            data.clear_midtrans_server_key
                                        }
                                    />
                                    <Button
                                        type="button"
                                        variant="ghost"
                                        size="icon"
                                        onClick={() =>
                                            setShowServerKey((prev) => !prev)
                                        }
                                        aria-label={
                                            showServerKey
                                                ? 'Hide server key'
                                                : 'Show server key'
                                        }
                                        className="absolute top-0 right-0 h-11 w-11"
                                    >
                                        {showServerKey ? (
                                            <EyeOff
                                                className="size-4"
                                                aria-hidden="true"
                                            />
                                        ) : (
                                            <Eye
                                                className="size-4"
                                                aria-hidden="true"
                                            />
                                        )}
                                    </Button>
                                </div>
                                {initialSettings.midtrans.server_key_source ===
                                    'database' && (
                                    <div className="flex items-center gap-2 pt-1">
                                        <Checkbox
                                            id="clear-server-key"
                                            checked={
                                                data.clear_midtrans_server_key
                                            }
                                            onCheckedChange={(checked) =>
                                                setData(
                                                    'clear_midtrans_server_key',
                                                    checked === true,
                                                )
                                            }
                                        />
                                        <Label
                                            htmlFor="clear-server-key"
                                            className="cursor-pointer text-xs font-normal text-muted-foreground"
                                        >
                                            Remove saved key from database and
                                            fall back to .env
                                        </Label>
                                    </div>
                                )}
                                <InputError
                                    message={errors.midtrans_server_key}
                                />
                            </div>
                        </div>

                        <div className="space-y-2">
                            <Label htmlFor="midtrans-signature-key">
                                Signature Secret Key (Webhook Verification)
                            </Label>
                            <div className="relative">
                                <Input
                                    id="midtrans-signature-key"
                                    type={
                                        showSignatureKey ? 'text' : 'password'
                                    }
                                    value={data.midtrans_signature_key}
                                    onChange={(e) =>
                                        setData(
                                            'midtrans_signature_key',
                                            e.target.value,
                                        )
                                    }
                                    placeholder={
                                        initialSettings.midtrans
                                            .signature_key_masked ??
                                        'Leave blank to use Server Key'
                                    }
                                    className="h-11 pr-11 font-mono text-base md:text-sm"
                                    autoComplete="new-password"
                                    disabled={data.clear_midtrans_signature_key}
                                />
                                <Button
                                    type="button"
                                    variant="ghost"
                                    size="icon"
                                    onClick={() =>
                                        setShowSignatureKey((prev) => !prev)
                                    }
                                    aria-label={
                                        showSignatureKey
                                            ? 'Hide signature secret key'
                                            : 'Show signature secret key'
                                    }
                                    className="absolute top-0 right-0 h-11 w-11"
                                >
                                    {showSignatureKey ? (
                                        <EyeOff
                                            className="size-4"
                                            aria-hidden="true"
                                        />
                                    ) : (
                                        <Eye
                                            className="size-4"
                                            aria-hidden="true"
                                        />
                                    )}
                                </Button>
                            </div>
                            <p className="text-xs text-muted-foreground">
                                Optional. Use this when Midtrans Access Keys
                                shows a separate Signature Secret Key from
                                Server Key. Falls back to Server Key when left
                                blank.
                            </p>
                            {initialSettings.midtrans.signature_key_source ===
                                'database' && (
                                <div className="flex items-center gap-2 pt-1">
                                    <Checkbox
                                        id="clear-signature-key"
                                        checked={
                                            data.clear_midtrans_signature_key
                                        }
                                        onCheckedChange={(checked) =>
                                            setData(
                                                'clear_midtrans_signature_key',
                                                checked === true,
                                            )
                                        }
                                    />
                                    <Label
                                        htmlFor="clear-signature-key"
                                        className="cursor-pointer text-xs font-normal text-muted-foreground"
                                    >
                                        Remove saved signature key and fall back
                                        to .env / Server Key
                                    </Label>
                                </div>
                            )}
                            <InputError
                                message={errors.midtrans_signature_key}
                            />
                        </div>

                        <div className="space-y-2">
                            <Label htmlFor="midtrans-snap-url">
                                Snap.js Script URL
                            </Label>
                            <Input
                                id="midtrans-snap-url"
                                type="url"
                                value={data.midtrans_snap_url}
                                onChange={(e) =>
                                    setData('midtrans_snap_url', e.target.value)
                                }
                                className="h-11 font-mono text-base md:text-sm"
                            />
                            <InputError message={errors.midtrans_snap_url} />
                        </div>

                        <div className="space-y-2 rounded-lg border border-border bg-muted/40 p-4">
                            <p className="text-xs font-semibold text-foreground">
                                Webhook Notification URL
                            </p>
                            <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
                                <code className="min-w-0 flex-1 truncate rounded border border-border bg-background px-3 py-2 font-mono text-xs text-foreground">
                                    {initialSettings.midtrans.webhook_url}
                                </code>
                                <Button
                                    type="button"
                                    variant="outline"
                                    className="min-h-11 shrink-0 gap-2"
                                    onClick={() =>
                                        handleCopy(
                                            initialSettings.midtrans
                                                .webhook_url,
                                            'Webhook URL',
                                        )
                                    }
                                >
                                    <Copy
                                        className="size-4"
                                        aria-hidden="true"
                                    />
                                    Copy URL
                                </Button>
                            </div>
                            <p className="text-xs text-zinc-600 dark:text-zinc-300">
                                Legacy alias kept active:{' '}
                                <span className="font-mono">
                                    {
                                        initialSettings.midtrans
                                            .legacy_webhook_url
                                    }
                                </span>
                            </p>
                        </div>
                    </CardContent>
                </Card>
            )}

            {data.non_cash_enabled &&
                data.active_provider === 'manual_qris' && (
                    <Card className="border border-border bg-card surface-ring">
                        <CardHeader>
                            <CardTitle>Manual QRIS Configuration</CardTitle>
                            <CardDescription>
                                Used when Manual QRIS is selected as the active
                                non-cash driver. Orders remain Pending until
                                confirmed on Orders.
                            </CardDescription>
                        </CardHeader>
                        <CardContent className="space-y-4">
                            <div className="space-y-2">
                                <Label htmlFor="qris-label">
                                    Display Label
                                </Label>
                                <Input
                                    id="qris-label"
                                    value={data.manual_qris_label}
                                    onChange={(e) =>
                                        setData(
                                            'manual_qris_label',
                                            e.target.value,
                                        )
                                    }
                                    placeholder="QRIS Toko"
                                    className="h-11 text-base md:text-sm"
                                />
                                <InputError
                                    message={errors.manual_qris_label}
                                />
                            </div>

                            <div className="space-y-2">
                                <Label htmlFor="qris-instructions">
                                    Cashier Instructions
                                </Label>
                                <Textarea
                                    id="qris-instructions"
                                    value={data.manual_qris_instructions}
                                    onChange={(e) =>
                                        setData(
                                            'manual_qris_instructions',
                                            e.target.value,
                                        )
                                    }
                                    className="min-h-24 text-base md:text-sm"
                                />
                                <InputError
                                    message={errors.manual_qris_instructions}
                                />
                            </div>

                            <div className="space-y-2">
                                <Label htmlFor="qris-image">
                                    QRIS Image (JPG, PNG, WEBP, max 2MB)
                                </Label>
                                <Input
                                    id="qris-image"
                                    type="file"
                                    accept="image/jpeg,image/png,image/webp"
                                    onChange={(e) => {
                                        const file =
                                            e.target.files?.[0] ?? null;
                                        setData('manual_qris_image', file);

                                        if (file) {
                                            setData(
                                                'remove_manual_qris_image',
                                                false,
                                            );
                                        }
                                    }}
                                    className="h-11 pt-2 text-base md:text-sm"
                                />
                                <InputError
                                    message={errors.manual_qris_image}
                                />

                                {initialSettings.manual_qris.has_image &&
                                    !data.remove_manual_qris_image && (
                                        <div className="flex flex-wrap items-center gap-4 pt-2">
                                            <img
                                                src={
                                                    initialSettings.manual_qris
                                                        .image_url
                                                }
                                                alt="Uploaded store QRIS"
                                                className="size-28 rounded-lg border border-border bg-white object-contain p-1"
                                            />
                                            <Button
                                                type="button"
                                                variant="outline"
                                                className="min-h-11 gap-2 text-destructive hover:bg-destructive/10 hover:text-destructive dark:text-red-400"
                                                onClick={() =>
                                                    setData(
                                                        'remove_manual_qris_image',
                                                        true,
                                                    )
                                                }
                                            >
                                                <Trash2
                                                    className="size-4"
                                                    aria-hidden="true"
                                                />
                                                Remove Image
                                            </Button>
                                        </div>
                                    )}
                            </div>
                        </CardContent>
                    </Card>
                )}

            {testResult && (
                <Alert variant={testResult.ok ? 'default' : 'destructive'}>
                    {testResult.ok ? (
                        <CheckCircle2
                            className="size-4 text-emerald-700 dark:text-emerald-400"
                            aria-hidden="true"
                        />
                    ) : (
                        <AlertCircle className="size-4" aria-hidden="true" />
                    )}
                    <AlertTitle>
                        {testResult.label} Connection Test{' '}
                        {testResult.ok ? 'Passed' : 'Failed'}
                    </AlertTitle>
                    <AlertDescription>{testResult.message}</AlertDescription>
                </Alert>
            )}

            <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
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
                    {processing ? 'Saving Settings…' : 'Save Payment Settings'}
                </Button>
                {data.non_cash_enabled && (
                    <Button
                        type="button"
                        variant="outline"
                        disabled={isTesting || processing}
                        onClick={handleTestConnection}
                        className="min-h-11 gap-2"
                    >
                        {isTesting ? (
                            <Loader2
                                className="size-4 animate-spin"
                                aria-hidden="true"
                            />
                        ) : (
                            <PlugZap className="size-4" aria-hidden="true" />
                        )}
                        {isTesting
                            ? 'Testing Connection…'
                            : `Test ${selectedProvider?.label ?? 'Active Gateway'}`}
                    </Button>
                )}
            </div>
        </form>
    );
}
