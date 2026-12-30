import { Form, Head } from '@inertiajs/react';
import { LoaderCircle } from 'lucide-react';
import InputError from '@/components/input-error';
import TextLink from '@/components/text-link';
import { Label } from '@/components/ui/label';
import { login } from '@/routes';
import { email } from '@/routes/password';

export default function ForgotPassword({ status }: { status?: string }) {
    return (
        <>
            <Head title="Lupa kata sandi" />

            {status && (
                <div
                    role="status"
                    className="mb-5 rounded-[16px] border border-[var(--sq-green)] bg-[var(--sq-canvas)] p-3.5 text-center text-sm font-medium text-[var(--sq-green)]"
                >
                    {status}
                </div>
            )}

            <div className="space-y-6">
                <Form {...email.form()}>
                    {({ processing, errors }) => (
                        <>
                            <div className="grid gap-2">
                                <Label
                                    htmlFor="email"
                                    className="text-sm font-medium text-[var(--sq-ink)]"
                                >
                                    Alamat email
                                </Label>
                                <input
                                    id="email"
                                    type="email"
                                    name="email"
                                    autoComplete="off"
                                    autoFocus
                                    placeholder="email@contoh.com"
                                    className="sq-input w-full"
                                />

                                <InputError message={errors.email} />
                            </div>

                            <div className="mt-6">
                                <button
                                    type="submit"
                                    className="sq-btn-primary w-full"
                                    disabled={processing}
                                    data-test="email-password-reset-link-button"
                                >
                                    {processing && (
                                        <LoaderCircle
                                            className="size-4 animate-spin"
                                            aria-hidden="true"
                                        />
                                    )}
                                    <span>Kirim Tautan Atur Ulang</span>
                                </button>
                            </div>
                        </>
                    )}
                </Form>

                <div className="text-center text-sm text-[var(--sq-ink-muted)]">
                    <span>Atau kembali ke halaman </span>
                    <TextLink
                        href={login()}
                        className="font-medium text-[var(--sq-blue)] no-underline hover:underline"
                    >
                        masuk
                    </TextLink>
                </div>
            </div>
        </>
    );
}

ForgotPassword.layout = {
    title: 'Lupa kata sandi',
    description:
        'Masukkan alamat email Anda untuk menerima tautan pengaturan ulang kata sandi.',
};
