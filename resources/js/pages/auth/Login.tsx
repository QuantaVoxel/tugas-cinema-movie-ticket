import { Form, Head, Link, usePage } from '@inertiajs/react';
import { useState } from 'react';
import { store } from '@/actions/App/Http/Controllers/Auth/LoginController';
import { BrandShieldMark } from '@/components/navigation/SidebarPrimitives';
import { Button, Input, ThemeToggle } from '@/components/ui';
import { home, register } from '@/routes';
import type { SharedProps } from '@/types';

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

            <div className="flex min-h-screen items-center justify-center bg-[var(--bg-canvas)] px-4 py-4 text-[var(--text-primary)] sm:px-6 sm:py-6">
                <div className="w-full max-w-[440px] overflow-hidden rounded-[24px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] shadow-[var(--shadow-shell)]">
                    <div className="flex items-center justify-between gap-3 border-b border-[var(--border-subtle)] px-6 py-4 sm:px-7">
                        <Link
                            href={home.url()}
                            className="inline-flex items-center gap-3 rounded-[12px] focus-ring"
                        >
                            <BrandShieldMark size="md" />
                            <div>
                                <p className="font-display text-sm leading-tight font-bold text-[var(--text-primary)]">
                                    Cinema Ticket
                                </p>
                                <p className="text-[11px] text-[var(--text-muted)]">
                                    Pesan tiket bioskop online
                                </p>
                            </div>
                        </Link>

                        <div className="flex items-center gap-2">
                            <ThemeToggle variant="compact" size="sm" />
                            <Link
                                href={home.url()}
                                className="inline-flex h-9 items-center rounded-[10px] border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-3 text-xs font-medium text-[var(--text-secondary)] focus-ring transition-colors hover:border-[var(--border-control)] hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)]"
                            >
                                Beranda
                            </Link>
                        </div>
                    </div>

                    <div className="space-y-5 px-6 py-6 sm:px-7">
                        <div className="space-y-1">
                            <h1 className="font-display text-[22px] leading-7 tracking-[-0.02em] text-[var(--text-primary)]">
                                <span className="font-bold">Masuk</span>{' '}
                                <span className="font-normal text-[var(--text-secondary)]">
                                    Akun
                                </span>
                            </h1>
                            <p className="text-xs leading-5 text-[var(--text-secondary)]">
                                Masuk untuk melanjutkan checkout kursi,
                                mengunggah bukti bayar, dan mengakses e-ticket
                                Anda.
                            </p>
                        </div>

                        {props.flash?.success && (
                            <div
                                role="status"
                                className="rounded-[12px] border border-[var(--status-success-border)] bg-[var(--status-success-bg)] px-3.5 py-2.5 text-xs font-medium text-[var(--status-success-text)]"
                            >
                                {props.flash.success}
                            </div>
                        )}

                        {props.flash?.error && (
                            <div
                                role="alert"
                                className="rounded-[12px] border border-[var(--status-danger-border)] bg-[var(--status-danger-bg)] px-3.5 py-2.5 text-xs font-medium text-[var(--status-danger-text)]"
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
                                                className="inline-flex cursor-pointer items-center justify-center rounded-[6px] p-1 text-[var(--text-muted)] focus-ring transition-colors hover:text-[var(--text-primary)]"
                                            >
                                                <EyeIcon
                                                    visible={showPassword}
                                                />
                                            </button>
                                        }
                                    />

                                    <div className="flex items-center justify-between pt-0.5">
                                        <label className="inline-flex cursor-pointer items-center gap-2.5 text-xs text-[var(--text-secondary)]">
                                            <input
                                                type="checkbox"
                                                name="remember"
                                                value="1"
                                                className="h-4 w-4 rounded-[4px] border-[var(--border-control)] bg-[var(--bg-surface)] accent-[var(--accent-primary)]"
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

                    <div className="border-t border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-6 py-3.5 text-center text-xs text-[var(--text-secondary)] sm:px-7">
                        Belum memiliki akun?{' '}
                        <Link
                            href={register.url()}
                            className="rounded-[6px] font-semibold text-[var(--accent-secondary-ink)] focus-ring transition-colors hover:text-[var(--text-primary)] hover:underline"
                        >
                            Daftar sebagai Pembeli
                        </Link>
                    </div>
                </div>
            </div>
        </>
    );
}
