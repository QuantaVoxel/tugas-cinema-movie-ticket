import { Form, Head, Link, usePage } from '@inertiajs/react';
import { useState } from 'react';
import { store } from '@/actions/App/Http/Controllers/Auth/LoginController';
import { Button, Input } from '@/components/ui';
import { home, register } from '@/routes';
import type { SharedProps } from '@/types';

function ShieldBrandLogo() {
    return (
        <svg
            width="36"
            height="36"
            viewBox="0 0 36 36"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
            aria-hidden="true"
        >
            <path
                d="M18 3.5L6.5 8v8.4c0 7.2 4.8 13.7 11.5 15.6 6.7-1.9 11.5-8.4 11.5-15.6V8L18 3.5Z"
                stroke="#E8402F"
                strokeOpacity="0.3"
                strokeWidth="1.25"
            />
            <path
                d="M18 6.2L9 9.7v6.6c0 5.6 3.7 10.7 9 12.2 5.3-1.5 9-6.6 9-12.2V9.7L18 6.2Z"
                fill="#E8402F"
            />
            <path
                d="M13.5 21V13.8h1.9l2.6 4.2 2.6-4.2h1.9V21h-1.7v-4.3l-2.1 3.3h-1.4l-2.1-3.3V21h-1.7Z"
                fill="#FFFFFF"
            />
        </svg>
    );
}

function EyeIcon({ visible }: { visible: boolean }) {
    if (visible) {
        return (
            <svg
                width="16"
                height="16"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.75"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
            >
                <path d="M17.94 17.94A10.9 10.9 0 0 1 12 20c-7 0-11-8-11-8a21.8 21.8 0 0 1 5.06-5.94" />
                <path d="M9.9 4.24A10.9 10.9 0 0 1 12 4c7 0 11 8 11 8a21.8 21.8 0 0 1-2.16 3.19" />
                <path d="m1 1 22 22" />
            </svg>
        );
    }

    return (
        <svg
            width="16"
            height="16"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.75"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
        >
            <path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7-10-7-10-7Z" />
            <circle cx="12" cy="12" r="3" />
        </svg>
    );
}

export default function Login() {
    const { props } = usePage<SharedProps>();
    const [showPassword, setShowPassword] = useState(false);

    return (
        <>
            <Head title="Masuk" />

            <div className="flex min-h-screen items-center justify-center bg-[#EEF0F3] px-4 py-4 sm:px-6 sm:py-6">
                <div className="w-full max-w-[440px] overflow-hidden rounded-[28px] border border-[#EEF0F2] bg-white shadow-[0_30px_80px_rgba(30,40,60,0.12)]">
                    <div className="flex items-center justify-between border-b border-[#EEF0F2] px-7 py-4 sm:px-8">
                        <Link
                            href={home.url()}
                            className="inline-flex items-center gap-3 rounded-[12px]"
                        >
                            <ShieldBrandLogo />
                            <div>
                                <p className="text-sm leading-tight font-bold text-[#23262D]">
                                    Cinema Ticket
                                </p>
                                <p className="text-[11px] text-[#8A8F98]">
                                    buy tickets online
                                </p>
                            </div>
                        </Link>

                        <Link
                            href={home.url()}
                            className="rounded-[10px] bg-[#F3F4F6] px-3 py-1.5 text-xs font-medium text-[#6B7078] transition-colors hover:bg-[#E8E9EC] hover:text-[#23262D]"
                        >
                            Beranda
                        </Link>
                    </div>

                    <div className="space-y-5 px-7 py-6 sm:px-8">
                        <div className="space-y-1">
                            <h1 className="text-[22px] leading-7 text-[#23262D]">
                                <span className="font-bold">Masuk</span>{' '}
                                <span className="font-normal text-[#6B7078]">
                                    Akun
                                </span>
                            </h1>
                            <p className="text-xs leading-5 text-[#6B7078]">
                                Masuk untuk melanjutkan checkout kursi,
                                mengunggah bukti bayar, dan mengakses e-ticket
                                Anda.
                            </p>
                        </div>

                        {props.flash?.success && (
                            <div
                                role="status"
                                className="rounded-[12px] border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-xs font-medium text-emerald-800"
                            >
                                {props.flash.success}
                            </div>
                        )}

                        {props.flash?.error && (
                            <div
                                role="alert"
                                className="rounded-[12px] border border-[#E8402F]/25 bg-[#FFF5F4] px-3.5 py-2.5 text-xs font-medium text-[#B83225]"
                            >
                                {props.flash.error}
                            </div>
                        )}

                        <Form
                            {...store.form()}
                            resetOnError={['password']}
                            className="space-y-4"
                        >
                            {({ errors, processing }) => (
                                <>
                                    <Input
                                        name="email"
                                        label="Alamat Email"
                                        type="email"
                                        placeholder="nama@email.com"
                                        autoComplete="email"
                                        autoFocus
                                        required
                                        error={errors.email}
                                    />

                                    <Input
                                        name="password"
                                        label="Kata Sandi"
                                        type={
                                            showPassword ? 'text' : 'password'
                                        }
                                        placeholder="Masukkan kata sandi"
                                        autoComplete="current-password"
                                        required
                                        error={errors.password}
                                        rightSlot={
                                            <button
                                                type="button"
                                                onClick={() =>
                                                    setShowPassword(
                                                        (prev) => !prev,
                                                    )
                                                }
                                                aria-label={
                                                    showPassword
                                                        ? 'Sembunyikan kata sandi'
                                                        : 'Tampilkan kata sandi'
                                                }
                                                className="inline-flex cursor-pointer items-center justify-center rounded-[6px] p-1 text-[#8A8F98] transition-colors hover:text-[#23262D]"
                                            >
                                                <EyeIcon
                                                    visible={showPassword}
                                                />
                                            </button>
                                        }
                                    />

                                    <div className="flex items-center justify-between pt-0.5">
                                        <label className="inline-flex cursor-pointer items-center gap-2.5 text-xs text-[#6B7078]">
                                            <input
                                                type="checkbox"
                                                name="remember"
                                                value="1"
                                                className="h-4 w-4 rounded-[4px] border-[#E6E8EB] text-[#E8402F] accent-[#E8402F]"
                                            />
                                            <span>
                                                Ingat saya di perangkat ini
                                            </span>
                                        </label>
                                    </div>

                                    <Button
                                        type="submit"
                                        variant="primary"
                                        size="lg"
                                        isLoading={processing}
                                        className="mt-2 w-full"
                                    >
                                        Masuk
                                    </Button>
                                </>
                            )}
                        </Form>
                    </div>

                    <div className="border-t border-[#EEF0F2] bg-[#F8F8F9] px-7 py-3.5 text-center text-xs text-[#6B7078] sm:px-8">
                        Belum memiliki akun?{' '}
                        <Link
                            href={register.url()}
                            className="font-semibold text-[#3FA9D8] transition-colors hover:text-[#23262D]"
                        >
                            Daftar sebagai Pembeli
                        </Link>
                    </div>
                </div>
            </div>
        </>
    );
}
