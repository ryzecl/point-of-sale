import { router } from '@inertiajs/react';
import type { FormEvent } from 'react';
import { useEffect, useId, useRef, useState } from 'react';
import InputError from '@/components/input-error';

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
        <section className="min-w-0 space-y-4 rounded-[24px] border border-[var(--sq-hairline)] bg-[var(--sq-canvas)] p-5 sm:p-6 lg:rounded-[32px]">
            {canEnterEmail && (
                <form onSubmit={submit} className="space-y-4">
                    <div className="space-y-1">
                        <h2 className="text-lg font-medium tracking-[-0.01em] text-[var(--sq-ink)]">
                            {purpose === 'checkout'
                                ? 'Email untuk pesanan ini'
                                : 'Cari pesanan lewat email'}
                        </h2>
                        <p
                            id={id + '-help'}
                            className="text-sm leading-6 text-[var(--sq-ink-muted)]"
                        >
                            {purpose === 'history'
                                ? 'Verifikasi email yang dipakai saat checkout untuk melihat pesanan dari perangkat lain.'
                                : settings.otpRequired
                                  ? 'Verifikasi email Anda sebelum membuat pesanan.'
                                  : 'Verifikasi email agar dapat menerima bukti pesanan bila toko mengirimkannya.'}
                        </p>
                    </div>
                    <div className="space-y-2">
                        <label
                            htmlFor={id + '-email'}
                            className="block text-sm font-medium text-[var(--sq-ink)]"
                        >
                            Alamat email
                            {required && (
                                <span
                                    className="ml-1 text-[var(--sq-critical)]"
                                    aria-hidden="true"
                                >
                                    *
                                </span>
                            )}
                        </label>
                        <input
                            id={id + '-email'}
                            type="email"
                            autoComplete="email"
                            autoCapitalize="none"
                            spellCheck={false}
                            maxLength={254}
                            required={required}
                            disabled={busy}
                            placeholder="email@contoh.com"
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
                            className="sq-input w-full"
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
                            className="text-sm font-medium text-[var(--sq-green)]"
                        >
                            Email terverifikasi
                        </p>
                    ) : !settings.available ? (
                        <p
                            role="status"
                            className="text-sm text-[var(--sq-ink-muted)]"
                        >
                            Verifikasi email sedang tidak tersedia sementara.
                        </p>
                    ) : showCode ? (
                        <>
                            <p
                                role="status"
                                className="text-sm text-[var(--sq-ink-muted)]"
                            >
                                Periksa kotak masuk Anda untuk kode enam digit.
                            </p>
                            <div className="space-y-2">
                                <label
                                    htmlFor={id + '-code'}
                                    className="block text-sm font-medium text-[var(--sq-ink)]"
                                >
                                    Kode verifikasi
                                    <span
                                        className="ml-1 text-[var(--sq-critical)]"
                                        aria-hidden="true"
                                    >
                                        *
                                    </span>
                                </label>
                                <input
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
                                    className="sq-input w-full font-public-mono tracking-widest tabular-nums"
                                />
                                <InputError
                                    id={id + '-code-error'}
                                    message={errors.code}
                                    role="alert"
                                />
                            </div>
                            <div className="flex flex-wrap gap-2">
                                <button
                                    type="submit"
                                    disabled={busy || code.length !== 6}
                                    className="sq-btn-primary"
                                >
                                    {action === 'verify'
                                        ? 'Memverifikasi…'
                                        : 'Verifikasi Email'}
                                </button>
                                <button
                                    type="button"
                                    className="sq-btn-outline tabular-nums"
                                    disabled={busy || resendIn > 0}
                                    onClick={() => send('send')}
                                >
                                    {action === 'send'
                                        ? 'Mengirim…'
                                        : resendIn > 0
                                          ? `Kirim ulang ${resendIn}d`
                                          : 'Kirim Ulang Kode'}
                                </button>
                            </div>
                        </>
                    ) : (
                        <>
                            <InputError message={errors.code} role="alert" />
                            {expired && (
                                <p
                                    role="status"
                                    className="text-sm text-[var(--sq-critical)]"
                                >
                                    Kode sudah kedaluwarsa. Silakan minta kode
                                    baru.
                                </p>
                            )}
                            <button
                                type="submit"
                                disabled={busy || !address || resendIn > 0}
                                className="sq-btn-secondary tabular-nums"
                            >
                                {action === 'send'
                                    ? 'Mengirim…'
                                    : resendIn > 0
                                      ? `Kirim kode dalam ${resendIn}d`
                                      : 'Kirim Kode'}
                            </button>
                        </>
                    )}
                </form>
            )}
            {canClearAccess && (
                <div
                    className={
                        canEnterEmail
                            ? 'space-y-3 border-t border-[var(--sq-hairline)] pt-4'
                            : 'space-y-3'
                    }
                >
                    <p className="text-sm text-[var(--sq-ink-muted)]">
                        Jika memakai perangkat bersama, hapus akses pesanan
                        setelah selesai.
                    </p>
                    {!canEnterEmail && (
                        <InputError message={errors.email} role="alert" />
                    )}
                    <button
                        type="button"
                        disabled={busy}
                        onClick={() => send('forget')}
                        className="sq-btn-outline"
                    >
                        {action === 'forget'
                            ? 'Menghapus akses…'
                            : 'Hapus Akses Pesanan'}
                    </button>
                </div>
            )}
        </section>
    );
}
