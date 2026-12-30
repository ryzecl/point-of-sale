import { router, useForm } from '@inertiajs/react';
import type { FormEvent } from 'react';
import { useState } from 'react';
import InputError from '@/components/input-error';
import { Button } from '@/components/ui/button';
import {
    Card,
    CardContent,
    CardDescription,
    CardHeader,
    CardTitle,
} from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

export interface EmailSettings {
    ready: boolean;
    source: 'env' | 'database';
    host: string;
    port: number;
    scheme: 'smtp' | 'smtps';
    from_address: string;
    from_name: string;
    has_credentials: boolean;
    otp_expiry_minutes: number;
    otp_resend_seconds: number;
    otp_max_attempts: number;
}

const otpSettings = [
    {
        key: 'otp_expiry_minutes',
        label: 'Code validity (minutes)',
        min: 1,
        max: 15,
    },
    {
        key: 'otp_resend_seconds',
        label: 'Resend delay (seconds)',
        min: 30,
        max: 300,
    },
    {
        key: 'otp_max_attempts',
        label: 'Attempts per code',
        min: 1,
        max: 10,
    },
] as const;

const selectClassName =
    'min-h-11 w-full rounded-md border border-input bg-background px-3 text-base focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none md:text-sm';

export default function EmailSettingsForm({
    initialSettings,
}: {
    initialSettings: EmailSettings;
}) {
    const form = useForm({
        source: initialSettings.source,
        host: initialSettings.host,
        port: String(initialSettings.port),
        scheme: initialSettings.scheme,
        username: '',
        password: '',
        clear_credentials: false,
        from_address: initialSettings.from_address,
        from_name: initialSettings.from_name,
        otp_expiry_minutes: String(initialSettings.otp_expiry_minutes),
        otp_resend_seconds: String(initialSettings.otp_resend_seconds),
        otp_max_attempts: String(initialSettings.otp_max_attempts),
    });
    const test = useForm({ recipient: '' });
    const [testingConnection, setTestingConnection] = useState(false);
    const busy = form.processing || test.processing || testingConnection;

    function save(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        form.put('/app-settings/email', {
            errorBag: 'emailSettings',
            preserveScroll: true,
            onSuccess: () => {
                form.setData('username', '');
                form.setData('password', '');
                form.setData('clear_credentials', false);
            },
        });
    }

    function testConnection() {
        setTestingConnection(true);
        router.post(
            '/app-settings/email/test-connection',
            {},
            {
                preserveScroll: true,
                onFinish: () => setTestingConnection(false),
            },
        );
    }

    function sendTest(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        test.post('/app-settings/email/test-message', {
            preserveScroll: true,
            errorBag: 'emailTest',
        });
    }

    return (
        <div className="max-w-3xl space-y-5">
            <form onSubmit={save} className="space-y-5">
                <Card>
                    <CardHeader>
                        <CardTitle>SMTP delivery</CardTitle>
                        <CardDescription>
                            Set the sender for order emails and verification
                            codes. After checking SMTP, enable customer email
                            under Feature Modules → Online Ordering.
                        </CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-4">
                        <div className="space-y-2">
                            <Label htmlFor="smtp-source">Configuration source</Label>
                            <select
                                id="smtp-source"
                                className={selectClassName}
                                value={form.data.source}
                                onChange={(event) =>
                                    form.setData(
                                        'source',
                                        event.target.value as EmailSettings['source'],
                                    )
                                }
                            >
                                <option value="env">Environment (.env)</option>
                                <option value="database">Saved SMTP settings</option>
                            </select>
                            <InputError message={form.errors.source} />
                        </div>

                        {form.data.source === 'env' ? (
                            <p className="text-sm text-muted-foreground">
                                Set MAIL_MAILER=smtp, the SMTP host and credentials,
                                and the sender address on the server.
                            </p>
                        ) : (
                            <div className="grid gap-4 sm:grid-cols-2">
                                <div className="space-y-2 sm:col-span-2">
                                    <Label htmlFor="smtp-host" required>Host</Label>
                                    <Input
                                        id="smtp-host"
                                        className="h-11 text-base md:text-sm"
                                        placeholder="smtp.example.com"
                                        value={form.data.host}
                                        onChange={(event) =>
                                            form.setData('host', event.target.value)
                                        }
                                        required
                                    />
                                    <InputError message={form.errors.host} />
                                </div>
                                <div className="space-y-2">
                                    <Label htmlFor="smtp-port" required>Port</Label>
                                    <Input
                                        id="smtp-port"
                                        className="h-11 text-base md:text-sm"
                                        type="number"
                                        min={1}
                                        max={65535}
                                        value={form.data.port}
                                        onChange={(event) =>
                                            form.setData('port', event.target.value)
                                        }
                                        required
                                    />
                                    <InputError message={form.errors.port} />
                                </div>
                                <div className="space-y-2">
                                    <Label htmlFor="smtp-scheme">Encryption</Label>
                                    <select
                                        id="smtp-scheme"
                                        className={selectClassName}
                                        value={form.data.scheme}
                                        onChange={(event) =>
                                            form.setData(
                                                'scheme',
                                                event.target.value as EmailSettings['scheme'],
                                            )
                                        }
                                    >
                                        <option value="smtp">STARTTLS</option>
                                        <option value="smtps">Implicit TLS</option>
                                    </select>
                                    <InputError message={form.errors.scheme} />
                                </div>
                                {(['username', 'password'] as const).map((field) => (
                                    <div key={field} className="space-y-2">
                                        <Label htmlFor={`smtp-${field}`}>
                                            {field === 'username' ? 'SMTP username' : 'SMTP password'}
                                        </Label>
                                        <Input
                                            id={`smtp-${field}`}
                                            type={field === 'password' ? 'password' : 'text'}
                                            autoComplete={field === 'password' ? 'new-password' : 'off'}
                                            className="h-11 text-base md:text-sm"
                                            disabled={form.data.clear_credentials}
                                            value={form.data[field]}
                                            onChange={(event) =>
                                                form.setData(field, event.target.value)
                                            }
                                        />
                                        <InputError message={form.errors[field]} />
                                    </div>
                                ))}
                                <p className="text-sm text-muted-foreground sm:col-span-2">
                                    Leave credentials blank to keep them for the
                                    same host, port, and encryption mode.
                                </p>
                                {(['from_address', 'from_name'] as const).map((field) => (
                                    <div key={field} className="space-y-2">
                                        <Label
                                            htmlFor={`smtp-${field}`}
                                            required={field === 'from_address'}
                                        >
                                            {field === 'from_address' ? 'Sender email' : 'Sender name'}
                                        </Label>
                                        <Input
                                            id={`smtp-${field}`}
                                            type={field === 'from_address' ? 'email' : 'text'}
                                            className="h-11 text-base md:text-sm"
                                            required={field === 'from_address'}
                                            value={form.data[field]}
                                            onChange={(event) =>
                                                form.setData(field, event.target.value)
                                            }
                                        />
                                        <InputError message={form.errors[field]} />
                                    </div>
                                ))}
                            </div>
                        )}

                        {initialSettings.has_credentials && (
                            <label className="flex min-h-11 items-center gap-2 text-sm">
                                <input
                                    type="checkbox"
                                    className="size-4 accent-primary"
                                    checked={form.data.clear_credentials}
                                    onChange={(event) =>
                                        form.setData('clear_credentials', event.target.checked)
                                    }
                                />
                                Clear saved SMTP credentials on save
                            </label>
                        )}
                        <InputError message={form.errors.clear_credentials} />
                    </CardContent>
                </Card>

                <Card>
                    <CardHeader>
                        <CardTitle>Email verification codes</CardTitle>
                        <CardDescription>
                            Set the code lifetime, resend delay, and retry limit.
                        </CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-4">
                        <div className="grid gap-4 sm:grid-cols-3">
                            {otpSettings.map(({ key, label, min, max }) => (
                                <div key={key} className="space-y-2">
                                    <Label htmlFor={key} required>{label}</Label>
                                    <Input
                                        id={key}
                                        type="number"
                                        min={min}
                                        max={max}
                                        className="h-11 text-base md:text-sm"
                                        value={form.data[key]}
                                        onChange={(event) =>
                                            form.setData(key, event.target.value)
                                        }
                                        required
                                    />
                                    <InputError message={form.errors[key]} />
                                </div>
                            ))}
                        </div>
                        <Button type="submit" className="min-h-11" disabled={busy}>
                            {form.processing ? 'Saving…' : 'Save email settings'}
                        </Button>
                    </CardContent>
                </Card>
            </form>

            <Card>
                <CardHeader>
                    <CardTitle>Verify delivery</CardTitle>
                    <CardDescription>
                        {initialSettings.ready
                            ? 'Test the connection and delivery with your saved settings.'
                            : 'Save a complete SMTP configuration before testing.'}
                    </CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                    <Button
                        type="button"
                        variant="outline"
                        className="min-h-11"
                        disabled={busy || !initialSettings.ready}
                        onClick={testConnection}
                    >
                        {testingConnection ? 'Testing…' : 'Test connection'}
                    </Button>
                    <form onSubmit={sendTest} className="space-y-2">
                        <Label htmlFor="email-test-recipient" required>Test recipient</Label>
                        <div className="grid gap-2 sm:grid-cols-[1fr_auto]">
                            <Input
                                id="email-test-recipient"
                                type="email"
                                className="h-11 text-base md:text-sm"
                                placeholder="you@example.com"
                                value={test.data.recipient}
                                onChange={(event) =>
                                    test.setData('recipient', event.target.value)
                                }
                                required
                            />
                            <Button
                                type="submit"
                                className="min-h-11"
                                disabled={busy || !initialSettings.ready}
                            >
                                {test.processing ? 'Sending…' : 'Send test email'}
                            </Button>
                        </div>
                        <InputError message={test.errors.recipient} />
                    </form>
                </CardContent>
            </Card>
        </div>
    );
}
