import { Form, Head } from '@inertiajs/react';
import TextLink from '@/components/text-link';
import { Spinner } from '@/components/ui/spinner';
import { logout } from '@/routes';
import { send } from '@/routes/verification';

export default function VerifyEmail({ status }: { status?: string }) {
    return (
        <>
            <Head title="Verifikasi email" />

            {status === 'verification-link-sent' && (
                <div
                    role="status"
                    className="mb-5 rounded-[16px] border border-[var(--sq-green)] bg-[var(--sq-canvas)] p-3.5 text-center text-sm font-medium text-[var(--sq-green)]"
                >
                    Tautan verifikasi baru telah dikirim ke alamat email Anda.
                </div>
            )}

            <Form {...send.form()} className="space-y-5 text-center">
                {({ processing }) => (
                    <>
                        <button
                            type="submit"
                            disabled={processing}
                            className="sq-btn-primary w-full"
                        >
                            {processing && <Spinner />}
                            <span>Kirim Ulang Email Verifikasi</span>
                        </button>

                        <TextLink
                            href={logout()}
                            className="inline-flex min-h-11 items-center text-sm font-medium text-[var(--sq-blue)] no-underline hover:underline"
                        >
                            Keluar
                        </TextLink>
                    </>
                )}
            </Form>
        </>
    );
}

VerifyEmail.layout = {
    title: 'Verifikasi email',
    description:
        'Silakan verifikasi alamat email Anda dengan mengklik tautan yang telah kami kirimkan.',
};
