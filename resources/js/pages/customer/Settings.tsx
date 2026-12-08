import { Form, Head, Link, useForm, usePage } from '@inertiajs/react';
import { useState, type FormEvent } from 'react';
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
    TabPanel,
    Tabs,
    ThemeToggle,
} from '@/components/ui';
import { logout } from '@/routes';
import { dashboard as adminDashboard } from '@/routes/admin';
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
    const [activeTab, setActiveTab] = useState<'profile' | 'security'>(
        'profile',
    );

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
        <AppShell activeNav="settings" size="wide">
            <Head title="Pengaturan Akun" />

            <div className="flex flex-1 flex-col">
                <header className="flex flex-wrap items-center justify-between gap-4 border-b border-[var(--border-subtle)] bg-[var(--bg-surface)] px-4 py-4 sm:px-8">
                    <div>
                        <p className="text-[11px] font-medium text-[var(--text-muted)]">
                            Akun &amp; preferensi
                        </p>
                        <h1 className="font-display text-xl leading-7 tracking-[-0.02em] text-[var(--text-primary)]">
                            <span className="font-bold">Pengaturan</span>{' '}
                            <span className="font-normal text-[var(--text-secondary)]">
                                Profil
                            </span>
                        </h1>
                    </div>

                    <div className="flex flex-wrap items-center gap-2.5">
                        <ThemeToggle variant="compact" size="sm" />

                        <Badge variant={isAdmin ? 'red' : 'info'}>
                            {isAdmin ? 'Admin' : 'Customer'}
                        </Badge>

                        {isAdmin && (
                            <Link
                                href={adminDashboard.url()}
                                className="inline-flex h-9 items-center gap-1.5 rounded-[10px] bg-[var(--accent-primary)] px-3.5 text-xs font-semibold text-[var(--text-on-accent)] shadow-[var(--shadow-primary-glow)] focus-ring transition-all duration-150 ease-out hover:-translate-y-px hover:bg-[var(--accent-primary-hover)]"
                            >
                                Buka Panel Admin
                            </Link>
                        )}

                        <Link
                            href={logout.url()}
                            method="post"
                            as="button"
                            className="inline-flex h-9 cursor-pointer items-center justify-center rounded-[10px] border border-[var(--border-control)] bg-[var(--bg-surface)] px-3.5 text-xs font-medium text-[var(--text-primary)] shadow-[var(--shadow-card)] focus-ring transition-colors hover:border-[var(--border-control-hover)] hover:bg-[var(--bg-elevated)]"
                        >
                            Keluar
                        </Link>
                    </div>
                </header>

                <div className="flex-1 space-y-4 bg-[var(--bg-seatmap)] px-4 py-5 sm:px-8">
                    {props.flash?.success && (
                        <div
                            role="status"
                            className="rounded-[14px] border border-[var(--status-success-border)] bg-[var(--status-success-bg)] px-4 py-2.5 text-xs font-medium text-[var(--status-success-text)]"
                        >
                            {props.flash.success}
                        </div>
                    )}

                    {props.flash?.error && (
                        <div
                            role="alert"
                            className="rounded-[14px] border border-[var(--status-danger-border)] bg-[var(--status-danger-bg)] px-4 py-2.5 text-xs font-medium text-[var(--status-danger-text)]"
                        >
                            {props.flash.error}
                        </div>
                    )}

                    {isAdmin && (
                        <Card
                            elevated
                            className="border-[var(--status-danger-border)] bg-[var(--bg-surface)]"
                        >
                            <CardContent className="flex flex-wrap items-center justify-between gap-3 py-3.5">
                                <div className="flex items-center gap-3">
                                    <span
                                        aria-hidden="true"
                                        className="inline-block h-2.5 w-2.5 shrink-0 rounded-full bg-[var(--accent-primary)]"
                                    />
                                    <div>
                                        <p className="text-xs font-bold text-[var(--text-primary)]">
                                            Pintu Masuk Backoffice Admin
                                        </p>
                                        <p className="text-[11px] text-[var(--text-secondary)]">
                                            Kelola film, lokasi, jadwal tayang,
                                            metode bayar, dan verifikasi
                                            pembayaran.
                                        </p>
                                    </div>
                                </div>

                                <Link
                                    href={adminDashboard.url()}
                                    className="inline-flex h-9 shrink-0 items-center justify-center rounded-[10px] bg-[var(--accent-primary)] px-4 text-xs font-semibold text-[var(--text-on-accent)] shadow-[var(--shadow-primary-glow)] focus-ring transition-all duration-150 ease-out hover:-translate-y-px hover:bg-[var(--accent-primary-hover)]"
                                >
                                    Buka Panel Admin
                                </Link>
                            </CardContent>
                        </Card>
                    )}

                    <Tabs
                        items={[
                            { value: 'profile', label: 'Profil & Bioskop' },
                            { value: 'security', label: 'Keamanan & Sesi' },
                        ]}
                        value={activeTab}
                        onChange={setActiveTab}
                        variant="segmented"
                        ariaLabel="Bagian pengaturan akun"
                    />

                    <TabPanel active={activeTab === 'profile'}>
                        <Card>
                            <form onSubmit={handleProfileSubmit}>
                                <CardHeader className="pb-3">
                                    <div>
                                        <CardTitle>
                                            Informasi Profil &amp; Bioskop
                                            Default
                                        </CardTitle>
                                        <CardDescription>
                                            Perbarui data diri, foto avatar, dan
                                            lokasi bioskop pilihan Anda.
                                        </CardDescription>
                                    </div>
                                </CardHeader>

                                <CardContent className="grid grid-cols-1 gap-5 lg:grid-cols-12">
                                    <div className="space-y-4 lg:col-span-5">
                                        <div className="flex items-center gap-3.5 rounded-[14px] border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-3">
                                            <div className="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-[12px] border border-[var(--border-subtle)] bg-[var(--bg-subtle)] font-display text-sm font-bold text-[var(--text-primary)]">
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
                                                <p className="truncate text-sm font-bold text-[var(--text-primary)]">
                                                    {profile.name}
                                                </p>
                                                <p className="truncate text-xs text-[var(--text-muted)]">
                                                    {profile.email}
                                                </p>
                                            </div>

                                            {profile.avatar_url &&
                                                !profileForm.data
                                                    .remove_avatar &&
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
                                                        Hapus
                                                    </Button>
                                                )}
                                        </div>

                                        <FileUploader
                                            label="Foto Avatar"
                                            accept="image/jpeg,image/png,image/webp"
                                            maxSizeMb={1}
                                            value={profileForm.data.avatar}
                                            existingPreviewUrl={
                                                existingPreviewUrl
                                            }
                                            onChange={(file) => {
                                                profileForm.setData(
                                                    'avatar',
                                                    file,
                                                );
                                                if (file) {
                                                    profileForm.setData(
                                                        'remove_avatar',
                                                        false,
                                                    );
                                                }
                                            }}
                                            hint="JPEG, PNG, atau WebP maks. 1 MB."
                                            error={profileForm.errors.avatar}
                                        />
                                    </div>

                                    <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:col-span-7">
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
                                                profileForm.data
                                                    .default_cinema_id
                                            }
                                            onChange={(e) =>
                                                profileForm.setData(
                                                    'default_cinema_id',
                                                    e.target.value,
                                                )
                                            }
                                            hint="Otomatis dipilih saat membuka pemesanan."
                                            error={
                                                profileForm.errors
                                                    .default_cinema_id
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
                                                    {cinema.name} —{' '}
                                                    {cinema.city}
                                                </option>
                                            ))}
                                        </Select>
                                    </div>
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
                    </TabPanel>

                    <TabPanel active={activeTab === 'security'}>
                        <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
                            <Card className="lg:col-span-7">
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

                                            <CardContent className="space-y-3.5">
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

                                                <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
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
                                                </div>

                                                {recentlySuccessful && (
                                                    <p className="text-xs font-medium text-[var(--status-success-text)]">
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

                            <Card surface="soft" className="lg:col-span-5">
                                <CardHeader>
                                    <div>
                                        <CardTitle>
                                            Sesi &amp; Keamanan
                                        </CardTitle>
                                        <CardDescription>
                                            Akhiri sesi aktif jika Anda memakai
                                            perangkat bersama.
                                        </CardDescription>
                                    </div>
                                </CardHeader>

                                <CardContent className="flex items-center justify-between gap-3">
                                    <div className="min-w-0">
                                        <p className="truncate text-xs font-semibold text-[var(--text-primary)]">
                                            {profile.email}
                                        </p>
                                        <p className="text-[11px] text-[var(--text-muted)]">
                                            Role aktif: {profile.role}
                                        </p>
                                    </div>

                                    <Link
                                        href={logout.url()}
                                        method="post"
                                        as="button"
                                        className="inline-flex h-9 shrink-0 cursor-pointer items-center justify-center rounded-[10px] border border-[var(--border-control)] bg-[var(--bg-surface)] px-3.5 text-xs font-semibold text-[var(--text-primary)] shadow-[var(--shadow-card)] focus-ring transition-colors hover:border-[var(--border-control-hover)] hover:bg-[var(--bg-elevated)]"
                                    >
                                        Keluar Akun
                                    </Link>
                                </CardContent>
                            </Card>
                        </div>
                    </TabPanel>
                </div>
            </div>
        </AppShell>
    );
}
