import { router } from '@inertiajs/react';
import type { FormEvent } from 'react';
import { useEffect, useId, useRef, useState } from 'react';
import InputError from '@/components/input-error';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

export interface EmailVerificationSettings {
    enabled: boolean;
    available: boolean;
    emailRequired: boolean;
    otpRequired: boolean;
    verifiedEmail: string | null;
    pendingEmail: string | null;
    resendAt: number | null;
    expiresAt: number | null;
    historyEnabled: boolean;
}

interface Props {
    settings: EmailVerificationSettings;
    purpose: 'checkout' | 'history';
    email: string;
    onEmailChange: (email: string | null) => void;
    onBusyChange?: (busy: boolean) => void;
    canClearAccess?: boolean;
    disabled?: boolean;
    emailError?: string;
}

type EmailAction = 'send' | 'verify' | 'forget';

export function normalizeEmail(email: string) {
    return email.trim().toLowerCase();
}

export default function EmailVerification({
    settings,
    purpose,
    email,
    onEmailChange,
    onBusyChange,
    canClearAccess = false,
    disabled = false,
    emailError,
}: Props) {
    const id = useId();
    const codeInput = useRef<HTMLInputElement>(null);
    const focusAfterSend = useRef(false);
    const [code, setCode] = useState('');
    const [action, setAction] = useState<EmailAction | null>(null);
    const [errors, setErrors] = useState<{ email?: string; code?: string }>({});
    const [now, setNow] = useState(() => Math.floor(Date.now() / 1000));
    const address = normalizeEmail(email);
    const canEnterEmail =
        settings.enabled && (purpose === 'checkout' || settings.historyEnabled);
    const verified = Boolean(address && address === settings.verifiedEmail);
    const pending = Boolean(address && address === settings.pendingEmail);
    const resendIn = pending ? Math.max(0, (settings.resendAt ?? 0) - now) : 0;
    const expired =
        pending && settings.expiresAt !== null && settings.expiresAt <= now;
    const showCode =
        canEnterEmail && settings.available && pending && !verified && !expired;
    const required =
        purpose === 'history' || settings.emailRequired || settings.otpRequired;
    const busy = disabled || action !== null;

    useEffect(() => {
        if (!settings.resendAt && !settings.expiresAt) {
            return;
        }

        const deadline = Math.max(
            settings.resendAt ?? 0,
            settings.expiresAt ?? 0,
        );
        const timer = window.setInterval(() => {
            const time = Math.floor(Date.now() / 1000);
            setNow(time);

            if (time >= deadline) {
                window.clearInterval(timer);
            }
        }, 1000);

        return () => window.clearInterval(timer);
    }, [settings.resendAt, settings.expiresAt]);

    useEffect(() => {
        if (showCode && !busy && focusAfterSend.current && codeInput.current) {
            focusAfterSend.current = false;
            codeInput.current.focus();
        }
    }, [showCode, busy]);

    function send(nextAction: EmailAction) {
        if (busy) {
            return;
        }

        setErrors({});
        setAction(nextAction);
        onBusyChange?.(true);
        focusAfterSend.current = nextAction === 'send';
        const payload =
            nextAction === 'forget'
                ? {}
                : {
                      email: address,
                      purpose,
                      ...(nextAction === 'verify' ? { code } : {}),
                  };

        router.post('/guest-email/' + nextAction, payload, {
            preserveState: true,
            preserveScroll: true,
            onSuccess: () => {
                setCode('');

                if (nextAction === 'forget') {
                    onEmailChange(null);
                }
            },
            onError: (responseErrors) => {
                focusAfterSend.current = false;
                setErrors({
                    email: responseErrors.email,
                    code: responseErrors.code,
                });
            },
            onFinish: () => {
                setAction(null);
                onBusyChange?.(false);
            },
        });
    }

    function submit(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();

        if (showCode && code.length === 6) {
            send('verify');
        } else if (
            !showCode &&
            address &&
            !verified &&
            !resendIn &&
            settings.available
        ) {
            send('send');
        }
    }

    function updateEmail(value: string) {
        setCode('');
        setErrors({});
        onEmailChange(value);
    }

    if (!canEnterEmail && !canClearAccess) {
        return null;
    }

    const emailMessage = errors.email ?? emailError;

    return (
        <section className="min-w-0 space-y-4 rounded-xl border border-border bg-card p-4 sm:p-5">
            {canEnterEmail && (
                <form onSubmit={submit} className="space-y-3">
                    <div className="space-y-1">
                        <h2 className="text-base font-semibold">
                            {purpose === 'checkout'
                                ? 'Email for this order'
                                : 'Find orders by email'}
                        </h2>
                        <p
                            id={id + '-help'}
                            className="text-sm text-muted-foreground"
                        >
                            {purpose === 'history'
                                ? 'Verify the email you used at checkout to see orders from other devices.'
                                : settings.otpRequired
                                  ? 'Verify your email before placing your order.'
                                  : 'Verify your email to receive purchase emails when the store sends them.'}
                        </p>
                    </div>
                    <div className="space-y-2">
                        <Label htmlFor={id + '-email'} required={required}>
                            Email address
                        </Label>
                        <Input
                            id={id + '-email'}
                            type="email"
                            autoComplete="email"
                            autoCapitalize="none"
                            spellCheck={false}
                            maxLength={254}
                            required={required}
                            disabled={busy}
                            value={email}
                            onChange={(event) =>
                                updateEmail(event.target.value)
                            }
                            aria-invalid={Boolean(emailMessage)}
                            aria-describedby={
                                emailMessage
                                    ? id + '-email-error'
                                    : id + '-help'
                            }
                            className="h-11 text-base md:text-sm"
                        />
                        <InputError
                            id={id + '-email-error'}
                            message={emailMessage}
                            role="alert"
                        />
                    </div>
                    {verified ? (
                        <p
                            role="status"
                            className="text-sm font-medium text-emerald-700 dark:text-emerald-300"
                        >
                            Email verified
                        </p>
                    ) : !settings.available ? (
                        <p
                            role="status"
                            className="text-sm text-muted-foreground"
                        >
                            Email verification is temporarily unavailable.
                        </p>
                    ) : showCode ? (
                        <>
                            <p
                                role="status"
                                className="text-sm text-muted-foreground"
                            >
                                Check your inbox for a six-digit code.
                            </p>
                            <div className="space-y-2">
                                <Label htmlFor={id + '-code'} required>
                                    Verification code
                                </Label>
                                <Input
                                    ref={codeInput}
                                    id={id + '-code'}
                                    type="text"
                                    inputMode="numeric"
                                    autoComplete="one-time-code"
                                    pattern="[0-9]{6}"
                                    maxLength={6}
                                    required
                                    disabled={busy}
                                    value={code}
                                    onChange={(event) => {
                                        setCode(
                                            event.target.value.replace(
                                                /\D/g,
                                                '',
                                            ),
                                        );
                                        setErrors({});
                                    }}
                                    aria-invalid={Boolean(errors.code)}
                                    aria-describedby={
                                        errors.code
                                            ? id + '-code-error'
                                            : undefined
                                    }
                                    className="h-11 font-mono text-base tracking-widest"
                                />
                                <InputError
                                    id={id + '-code-error'}
                                    message={errors.code}
                                    role="alert"
                                />
                            </div>
                            <div className="flex flex-wrap gap-2">
                                <Button
                                    type="submit"
                                    disabled={busy || code.length !== 6}
                                    className="min-h-11"
                                >
                                    {action === 'verify'
                                        ? 'Verifying…'
                                        : 'Verify email'}
                                </Button>
                                <Button
                                    type="button"
                                    variant="outline"
                                    className="min-h-11 tabular-nums"
                                    disabled={busy || resendIn > 0}
                                    onClick={() => send('send')}
                                >
                                    {action === 'send'
                                        ? 'Sending…'
                                        : resendIn > 0
                                          ? `Resend in ${resendIn}s`
                                          : 'Resend code'}
                                </Button>
                            </div>
                        </>
                    ) : (
                        <>
                            <InputError message={errors.code} role="alert" />
                            {expired && (
                                <p
                                    role="status"
                                    className="text-sm text-muted-foreground"
                                >
                                    This code expired. Request a new code.
                                </p>
                            )}
                            <Button
                                type="submit"
                                variant="outline"
                                disabled={busy || !address || resendIn > 0}
                                className="min-h-11 tabular-nums"
                            >
                                {action === 'send'
                                    ? 'Sending…'
                                    : resendIn > 0
                                      ? `Send code in ${resendIn}s`
                                      : 'Send code'}
                            </Button>
                        </>
                    )}
                </form>
            )}
            {canClearAccess && (
                <div
                    className={
                        canEnterEmail
                            ? 'space-y-2 border-t border-border pt-3'
                            : 'space-y-2'
                    }
                >
                    <p className="text-sm text-muted-foreground">
                        On a shared device, clear access to your orders when you
                        finish.
                    </p>
                    {!canEnterEmail && (
                        <InputError message={errors.email} role="alert" />
                    )}
                    <Button
                        type="button"
                        variant="outline"
                        disabled={busy}
                        onClick={() => send('forget')}
                        className="min-h-11"
                    >
                        {action === 'forget'
                            ? 'Clearing access…'
                            : 'Clear order access'}
                    </Button>
                </div>
            )}
        </section>
    );
}
