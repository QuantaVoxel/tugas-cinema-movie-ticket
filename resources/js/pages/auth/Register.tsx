import { Form, Head, Link } from '@inertiajs/react';
import { useState } from 'react';
import { store } from '@/actions/App/Http/Controllers/Auth/RegisterController';
import { BrandShieldMark } from '@/components/navigation/SidebarPrimitives';
import { Button, Input, ThemeToggle } from '@/components/ui';
import { home, login } from '@/routes';

export default function Register() {
    const [showPassword, setShowPassword] = useState(false);

    return (
        <>
            <Head title="Daftar Akun" />

            <div className="flex min-h-screen items-center justify-center bg-[var(--bg-canvas)] px-4 py-4 text-[var(--text-primary)] sm:px-6 sm:py-6">
                <div className="w-full max-w-[520px] overflow-hidden rounded-[24px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] shadow-[var(--shadow-shell)]">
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

                    <div className="space-y-4 px-6 py-5 sm:px-7 sm:py-6">
                        <div className="space-y-1">
                            <h1 className="font-display text-[22px] leading-7 tracking-[-0.02em] text-[var(--text-primary)]">
                                <span className="font-bold">Daftar</span>{' '}
                                <span className="font-normal text-[var(--text-secondary)]">
                                    Akun Pembeli
                                </span>
                            </h1>
                            <p className="text-xs leading-5 text-[var(--text-secondary)]">
                                Buat akun pelanggan untuk memilih kursi favorit,
                                mengunggah bukti bayar, dan menyimpan e-ticket.
                            </p>
                        </div>

                        <Form
                            {...store.form()}
                            resetOnError={['password', 'password_confirmation']}
                            className="space-y-3.5"
                        >
                            {({ errors, processing }) => (
                                <>
                                    <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
                                        <Input
                                            name="name"
                                            label="Nama Lengkap"
                                            type="text"
                                            placeholder="Contoh: Nadia Pratama"
                                            autoComplete="name"
                                            autoFocus
                                            required
                                            error={errors.name}
                                        />

                                        <Input
                                            name="phone"
                                            label="Nomor HP / WA (Opsional)"
                                            type="tel"
                                            placeholder="0812xxxxxxxx"
                                            autoComplete="tel"
                                            error={errors.phone}
                                        />
                                    </div>

                                    <Input
                                        name="email"
                                        label="Alamat Email"
                                        type="email"
                                        placeholder="nama@email.com"
                                        autoComplete="email"
                                        required
                                        error={errors.email}
                                    />

                                    <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
                                        <Input
                                            name="password"
                                            label="Kata Sandi"
                                            type={
                                                showPassword
                                                    ? 'text'
                                                    : 'password'
                                            }
                                            placeholder="Min. 8 karakter"
                                            autoComplete="new-password"
                                            required
                                            error={errors.password}
                                        />

                                        <Input
                                            name="password_confirmation"
                                            label="Konfirmasi Kata Sandi"
                                            type={
                                                showPassword
                                                    ? 'text'
                                                    : 'password'
                                            }
                                            placeholder="Ulangi kata sandi"
                                            autoComplete="new-password"
                                            required
                                            error={errors.password_confirmation}
                                        />
                                    </div>

                                    <label className="inline-flex cursor-pointer items-center gap-2.5 text-xs text-[var(--text-secondary)]">
                                        <input
                                            type="checkbox"
                                            checked={showPassword}
                                            onChange={(e) =>
                                                setShowPassword(
                                                    e.target.checked,
                                                )
                                            }
                                            className="h-4 w-4 rounded-[4px] border-[var(--border-control)] bg-[var(--bg-surface)] accent-[var(--accent-primary)]"
                                        />
                                        <span>Tampilkan kata sandi</span>
                                    </label>

                                    <Button
                                        type="submit"
                                        variant="primary"
                                        size="lg"
                                        isLoading={processing}
                                        className="mt-2 w-full"
                                    >
                                        Daftar Sekarang
                                    </Button>
                                </>
                            )}
                        </Form>
                    </div>

                    <div className="border-t border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-6 py-3.5 text-center text-xs text-[var(--text-secondary)] sm:px-7">
                        Sudah mempunyai akun?{' '}
                        <Link
                            href={login.url()}
                            className="rounded-[6px] font-semibold text-[var(--accent-secondary-ink)] focus-ring transition-colors hover:text-[var(--text-primary)] hover:underline"
                        >
                            Masuk di sini
                        </Link>
                    </div>
                </div>
            </div>
        </>
    );
}
