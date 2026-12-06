import { Form, Head, Link } from '@inertiajs/react';
import { useState } from 'react';
import { store } from '@/actions/App/Http/Controllers/Auth/RegisterController';
import { Button, Input } from '@/components/ui';
import { home, login } from '@/routes';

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

export default function Register() {
    const [showPassword, setShowPassword] = useState(false);

    return (
        <>
            <Head title="Daftar Akun" />

            <div className="flex min-h-screen items-center justify-center bg-[#EEF0F3] px-4 py-4 sm:px-6 sm:py-6">
                <div className="w-full max-w-[520px] overflow-hidden rounded-[28px] border border-[#EEF0F2] bg-white shadow-[0_30px_80px_rgba(30,40,60,0.12)]">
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

                    <div className="space-y-4 px-7 py-5 sm:px-8 sm:py-6">
                        <div className="space-y-1">
                            <h1 className="text-[22px] leading-7 text-[#23262D]">
                                <span className="font-bold">Daftar</span>{' '}
                                <span className="font-normal text-[#6B7078]">
                                    Akun Pembeli
                                </span>
                            </h1>
                            <p className="text-xs leading-5 text-[#6B7078]">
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

                                    <label className="inline-flex cursor-pointer items-center gap-2.5 text-xs text-[#6B7078]">
                                        <input
                                            type="checkbox"
                                            checked={showPassword}
                                            onChange={(e) =>
                                                setShowPassword(
                                                    e.target.checked,
                                                )
                                            }
                                            className="h-4 w-4 rounded-[4px] border-[#E6E8EB] text-[#E8402F] accent-[#E8402F]"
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

                    <div className="border-t border-[#EEF0F2] bg-[#F8F8F9] px-7 py-3.5 text-center text-xs text-[#6B7078] sm:px-8">
                        Sudah mempunyai akun?{' '}
                        <Link
                            href={login.url()}
                            className="font-semibold text-[#3FA9D8] transition-colors hover:text-[#23262D]"
                        >
                            Masuk di sini
                        </Link>
                    </div>
                </div>
            </div>
        </>
    );
}
