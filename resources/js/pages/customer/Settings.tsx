import { Form, Head, Link, useForm, usePage } from '@inertiajs/react';
import type { FormEvent } from 'react';
import {
    update,
    updatePassword,
} from '@/actions/App/Http/Controllers/Customer/SettingsController';
import { AppShell } from '@/components/cinema';
import {
    Badge,
    Button,
    Card,
    CardContent,
    CardDescription,
    CardFooter,
    CardHeader,
    CardTitle,
    FileUploader,
    Input,
    Select,
} from '@/components/ui';
import { logout } from '@/routes';
import type { SharedProps, UserRole } from '@/types';

interface CinemaOption {
    id: number;
    name: string;
    city: string;
}

interface SettingsProfile {
    id: number;
    name: string;
    email: string;
    phone: string | null;
    role: UserRole;
    avatar_url: string | null;
    default_cinema_id: number | null;
}

interface SettingsPageProps {
    profile: SettingsProfile;
    cinemas: CinemaOption[];
}

interface ProfileFormData {
    name: string;
    email: string;
    phone: string;
    default_cinema_id: string;
    avatar: File | null;
    remove_avatar: boolean;
}

export default function Settings({ profile, cinemas }: SettingsPageProps) {
    const { props } = usePage<SharedProps>();
    const isAdmin = profile.role === 'admin';

    const profileForm = useForm<ProfileFormData>({
        name: profile.name,
        email: profile.email,
        phone: profile.phone ?? '',
        default_cinema_id:
            profile.default_cinema_id !== null
                ? String(profile.default_cinema_id)
                : '',
        avatar: null,
        remove_avatar: false,
    });

    const handleProfileSubmit = (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();

        profileForm.transform((data) => ({
            ...data,
            phone: data.phone.trim() !== '' ? data.phone.trim() : null,
            default_cinema_id: data.default_cinema_id || null,
            _method: 'patch',
        }));

        profileForm.post(update.url(), {
            forceFormData: true,
            preserveScroll: true,
            onSuccess: () => {
                profileForm.setData('avatar', null);
                profileForm.setData('remove_avatar', false);
            },
        });
    };

    const existingPreviewUrl = profileForm.data.remove_avatar
        ? null
        : profile.avatar_url;

    return (
        <AppShell activeNav="settings">
            <Head title="Pengaturan Akun" />

            <div className="flex flex-1 flex-col">
                <header className="flex flex-wrap items-center justify-between gap-4 border-b border-[#EEF0F2] px-6 py-6 sm:px-10">
                    <div>
                        <p className="text-[11px] text-[#8A8F98]">
                            akun & preferensi
                        </p>
                        <h1 className="text-xl leading-7 text-[#23262D]">
                            <span className="font-bold">Pengaturan</span>{' '}
                            <span className="font-normal text-[#6B7078]">
                                Profil
                            </span>
                        </h1>
                    </div>

                    <div className="flex flex-wrap items-center gap-2.5">
                        <Badge variant={isAdmin ? 'red' : 'blue'}>
                            {isAdmin ? 'Admin' : 'Customer'}
                        </Badge>

                        {isAdmin && (
                            <Link
                                href="/admin"
                                className="inline-flex h-9 items-center gap-1.5 rounded-[10px] bg-[#E8402F] px-3.5 text-xs font-semibold text-white shadow-[0_8px_20px_rgba(232,64,47,0.35)] transition-all duration-150 ease-out hover:-translate-y-px hover:bg-[#DC3626]"
                            >
                                Buka Panel Admin
                            </Link>
                        )}

                        <Link
                            href={logout.url()}
                            method="post"
                            as="button"
                            className="inline-flex h-9 cursor-pointer items-center justify-center rounded-[10px] border border-[#E6E8EB] bg-white px-3.5 text-xs font-medium text-[#23262D] shadow-[0_2px_8px_rgba(30,40,60,0.04)] transition-colors hover:border-[#D5D8DD] hover:bg-[#F8F8F9]"
                        >
                            Keluar
                        </Link>
                    </div>
                </header>

                <div className="flex-1 space-y-6 bg-[#F8F8F9] px-6 py-6 sm:px-10 sm:py-8">
                    {props.flash?.success && (
                        <div
                            role="status"
                            className="rounded-[14px] border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs font-medium text-emerald-800"
                        >
                            {props.flash.success}
                        </div>
                    )}

                    {props.flash?.error && (
                        <div
                            role="alert"
                            className="rounded-[14px] border border-[#E8402F]/25 bg-[#FFF5F4] px-4 py-3 text-xs font-medium text-[#B83225]"
                        >
                            {props.flash.error}
                        </div>
                    )}

                    {isAdmin && (
                        <Card elevated className="border-[#E8402F]/20 bg-white">
                            <CardContent className="flex flex-wrap items-center justify-between gap-4 pt-6">
                                <div className="space-y-1">
                                    <div className="flex items-center gap-2">
                                        <span className="inline-block h-2 w-2 rounded-full bg-[#E8402F]" />
                                        <p className="text-sm font-bold text-[#23262D]">
                                            Pintu Masuk Backoffice Admin
                                        </p>
                                    </div>
                                    <p className="text-xs leading-5 text-[#6B7078]">
                                        Kelola katalog film, lokasi & studio,
                                        jadwal tayang, metode pembayaran manual,
                                        dan antrean verifikasi bukti transfer.
                                    </p>
                                </div>

                                <Link
                                    href="/admin"
                                    className="inline-flex h-11 shrink-0 items-center justify-center rounded-[12px] bg-[#E8402F] px-5 text-sm font-semibold text-white shadow-[0_8px_20px_rgba(232,64,47,0.35)] transition-all duration-150 ease-out hover:-translate-y-px hover:bg-[#DC3626]"
                                >
                                    Buka Panel Admin
                                </Link>
                            </CardContent>
                        </Card>
                    )}

                    <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
                        <Card className="lg:col-span-7">
                            <form onSubmit={handleProfileSubmit}>
                                <CardHeader>
                                    <div>
                                        <CardTitle>
                                            Informasi Profil & Bioskop Default
                                        </CardTitle>
                                        <CardDescription>
                                            Perbarui nama, email, nomor HP, foto
                                            avatar, dan lokasi bioskop pilihan
                                            Anda.
                                        </CardDescription>
                                    </div>
                                </CardHeader>

                                <CardContent className="space-y-4">
                                    <div className="flex items-center gap-4 rounded-[16px] bg-[#F8F8F9] p-3.5">
                                        <div className="flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-[14px] bg-[#E8E9EC] text-sm font-bold text-[#23262D]">
                                            {existingPreviewUrl ? (
                                                <img
                                                    src={existingPreviewUrl}
                                                    alt={profile.name}
                                                    className="h-full w-full object-cover"
                                                />
                                            ) : (
                                                profile.name
                                                    .slice(0, 2)
                                                    .toUpperCase()
                                            )}
                                        </div>

                                        <div className="min-w-0 flex-1">
                                            <p className="truncate text-sm font-bold text-[#23262D]">
                                                {profile.name}
                                            </p>
                                            <p className="truncate text-xs text-[#8A8F98]">
                                                {profile.email}
                                            </p>
                                        </div>

                                        {profile.avatar_url &&
                                            !profileForm.data.remove_avatar &&
                                            !profileForm.data.avatar && (
                                                <Button
                                                    type="button"
                                                    variant="ghost"
                                                    size="sm"
                                                    onClick={() =>
                                                        profileForm.setData(
                                                            'remove_avatar',
                                                            true,
                                                        )
                                                    }
                                                >
                                                    Hapus Foto
                                                </Button>
                                            )}
                                    </div>

                                    <FileUploader
                                        label="Foto Avatar"
                                        accept="image/jpeg,image/png,image/webp"
                                        maxSizeMb={1}
                                        value={profileForm.data.avatar}
                                        existingPreviewUrl={existingPreviewUrl}
                                        onChange={(file) => {
                                            profileForm.setData('avatar', file);
                                            if (file) {
                                                profileForm.setData(
                                                    'remove_avatar',
                                                    false,
                                                );
                                            }
                                        }}
                                        hint="Format JPEG, PNG, atau WebP. Ukuran maksimal 1 MB."
                                        error={profileForm.errors.avatar}
                                    />

                                    <Input
                                        name="name"
                                        label="Nama Lengkap"
                                        type="text"
                                        value={profileForm.data.name}
                                        onChange={(e) =>
                                            profileForm.setData(
                                                'name',
                                                e.target.value,
                                            )
                                        }
                                        required
                                        error={profileForm.errors.name}
                                    />

                                    <Input
                                        name="email"
                                        label="Alamat Email"
                                        type="email"
                                        value={profileForm.data.email}
                                        onChange={(e) =>
                                            profileForm.setData(
                                                'email',
                                                e.target.value,
                                            )
                                        }
                                        required
                                        error={profileForm.errors.email}
                                    />

                                    <Input
                                        name="phone"
                                        label="Nomor HP / WhatsApp"
                                        type="tel"
                                        placeholder="0812xxxxxxxx"
                                        value={profileForm.data.phone}
                                        onChange={(e) =>
                                            profileForm.setData(
                                                'phone',
                                                e.target.value,
                                            )
                                        }
                                        error={profileForm.errors.phone}
                                    />

                                    <Select
                                        name="default_cinema_id"
                                        label="Lokasi Bioskop Default"
                                        value={
                                            profileForm.data.default_cinema_id
                                        }
                                        onChange={(e) =>
                                            profileForm.setData(
                                                'default_cinema_id',
                                                e.target.value,
                                            )
                                        }
                                        hint="Bioskop ini otomatis dipilih saat Anda membuka layar pemesanan."
                                        error={
                                            profileForm.errors.default_cinema_id
                                        }
                                    >
                                        <option value="">
                                            Otomatis (bioskop aktif pertama)
                                        </option>
                                        {cinemas.map((cinema) => (
                                            <option
                                                key={cinema.id}
                                                value={String(cinema.id)}
                                            >
                                                {cinema.name} — {cinema.city}
                                            </option>
                                        ))}
                                    </Select>
                                </CardContent>

                                <CardFooter>
                                    <Button
                                        type="submit"
                                        variant="primary"
                                        isLoading={profileForm.processing}
                                    >
                                        Simpan Profil
                                    </Button>
                                </CardFooter>
                            </form>
                        </Card>

                        <div className="space-y-6 lg:col-span-5">
                            <Card>
                                <Form
                                    {...updatePassword.form()}
                                    resetOnSuccess
                                    resetOnError={[
                                        'current_password',
                                        'password',
                                        'password_confirmation',
                                    ]}
                                >
                                    {({
                                        errors,
                                        processing,
                                        recentlySuccessful,
                                    }) => (
                                        <>
                                            <CardHeader>
                                                <div>
                                                    <CardTitle>
                                                        Ubah Kata Sandi
                                                    </CardTitle>
                                                    <CardDescription>
                                                        Gunakan minimal 8
                                                        karakter untuk menjaga
                                                        keamanan akun.
                                                    </CardDescription>
                                                </div>
                                            </CardHeader>

                                            <CardContent className="space-y-4">
                                                <Input
                                                    name="current_password"
                                                    label="Kata Sandi Saat Ini"
                                                    type="password"
                                                    autoComplete="current-password"
                                                    required
                                                    error={
                                                        errors.current_password
                                                    }
                                                />

                                                <Input
                                                    name="password"
                                                    label="Kata Sandi Baru"
                                                    type="password"
                                                    autoComplete="new-password"
                                                    required
                                                    error={errors.password}
                                                />

                                                <Input
                                                    name="password_confirmation"
                                                    label="Konfirmasi Kata Sandi Baru"
                                                    type="password"
                                                    autoComplete="new-password"
                                                    required
                                                    error={
                                                        errors.password_confirmation
                                                    }
                                                />

                                                {recentlySuccessful && (
                                                    <p className="text-xs font-medium text-emerald-700">
                                                        Kata sandi berhasil
                                                        diperbarui.
                                                    </p>
                                                )}
                                            </CardContent>

                                            <CardFooter>
                                                <Button
                                                    type="submit"
                                                    variant="accent"
                                                    isLoading={processing}
                                                >
                                                    Perbarui Kata Sandi
                                                </Button>
                                            </CardFooter>
                                        </>
                                    )}
                                </Form>
                            </Card>

                            <Card surface="soft">
                                <CardHeader>
                                    <div>
                                        <CardTitle>Sesi & Keamanan</CardTitle>
                                        <CardDescription>
                                            Akhiri sesi aktif jika Anda memakai
                                            perangkat bersama.
                                        </CardDescription>
                                    </div>
                                </CardHeader>

                                <CardContent className="flex items-center justify-between gap-3">
                                    <div className="min-w-0">
                                        <p className="truncate text-xs font-semibold text-[#23262D]">
                                            {profile.email}
                                        </p>
                                        <p className="text-[11px] text-[#8A8F98]">
                                            Role aktif: {profile.role}
                                        </p>
                                    </div>

                                    <Link
                                        href={logout.url()}
                                        method="post"
                                        as="button"
                                        className="inline-flex h-9 shrink-0 cursor-pointer items-center justify-center rounded-[10px] border border-[#E6E8EB] bg-white px-3.5 text-xs font-semibold text-[#23262D] shadow-[0_2px_8px_rgba(30,40,60,0.04)] transition-colors hover:border-[#D5D8DD] hover:bg-[#F3F4F6]"
                                    >
                                        Keluar Akun
                                    </Link>
                                </CardContent>
                            </Card>
                        </div>
                    </div>
                </div>
            </div>
        </AppShell>
    );
}
