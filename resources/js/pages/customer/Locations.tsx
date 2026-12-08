import { Form, Head, router, usePage } from '@inertiajs/react';
import { useState } from 'react';
import {
    index as locationsIndex,
    select as selectLocation,
} from '@/actions/App/Http/Controllers/Customer/LocationController';
import { AdminPreviewBanner, AppShell } from '@/components/cinema';
import { Badge, Button, Card, CardContent } from '@/components/ui';
import { cn } from '@/lib/utils';
import type { SharedProps } from '@/types';

interface LocationCinema {
    id: number;
    name: string;
    slug: string;
    city: string;
    address: string | null;
    timezone: string;
    studios_count: number;
    active_movies_count: number;
}

interface LocationsPageProps {
    cinemas: LocationCinema[];
    cities: string[];
    filters: {
        city: string;
    };
}

export default function Locations({
    cinemas,
    cities,
    filters,
}: LocationsPageProps) {
    const { props } = usePage<SharedProps>();
    const activeCinema = props.activeCinema ?? null;
    const isAdminPreview = props.auth?.user?.role === 'admin';
    const [selectedCity, setSelectedCity] = useState(filters.city);

    const handleCityFilter = (city: string) => {
        const nextCity = selectedCity === city ? '' : city;
        setSelectedCity(nextCity);

        const query: Record<string, string> = {};
        if (nextCity !== '') {
            query.city = nextCity;
        }

        router.get(
            locationsIndex.url({ query }),
            {},
            { preserveState: true, replace: true },
        );
    };

    return (
        <AppShell activeNav="locations" size="wide" viewportFit>
            <Head title="Lokasi Bioskop" />

            <div className="flex flex-1 flex-col">
                <header className="flex flex-wrap items-center justify-between gap-4 border-b border-[var(--border-subtle)] bg-[var(--bg-surface)] px-4 py-4 sm:px-8">
                    <div>
                        <p className="text-[11px] font-medium text-[var(--text-muted)]">
                            Cabang bioskop aktif
                        </p>
                        <h1 className="font-display text-xl leading-7 tracking-[-0.02em] text-[var(--text-primary)]">
                            <span className="font-bold">Pilih</span>{' '}
                            <span className="font-normal text-[var(--text-secondary)]">
                                Lokasi Bioskop
                            </span>
                        </h1>
                    </div>

                    {activeCinema && (
                        <div className="inline-flex h-9 items-center gap-2 rounded-[12px] border border-[var(--status-info-border)] bg-[var(--accent-secondary-soft)] px-3.5 text-xs font-semibold text-[var(--accent-secondary-ink)]">
                            <span
                                aria-hidden="true"
                                className="h-2 w-2 rounded-full bg-[var(--accent-secondary-ink)]"
                            />
                            <span>Aktif: {activeCinema.name}</span>
                        </div>
                    )}
                </header>

                <div className="flex-1 space-y-5 bg-[var(--bg-seatmap)] px-4 py-5 sm:px-8">
                    <AdminPreviewBanner />

                    {cities.length > 1 && (
                        <div className="flex flex-wrap items-center gap-2">
                            <span className="text-[11px] font-medium text-[var(--text-muted)]">
                                Kota:
                            </span>
                            <button
                                type="button"
                                onClick={() => handleCityFilter('')}
                                className={cn(
                                    'h-8 cursor-pointer rounded-[10px] px-3 text-xs font-medium focus-ring transition-colors',
                                    selectedCity === ''
                                        ? 'bg-[var(--text-primary)] font-semibold text-[var(--bg-surface)] shadow-[var(--shadow-card)]'
                                        : 'border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:border-[var(--border-control)] hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)]',
                                )}
                            >
                                Semua Kota
                            </button>
                            {cities.map((city) => {
                                const isActive = selectedCity === city;

                                return (
                                    <button
                                        key={city}
                                        type="button"
                                        onClick={() => handleCityFilter(city)}
                                        className={cn(
                                            'h-8 cursor-pointer rounded-[10px] px-3 text-xs font-medium focus-ring transition-colors',
                                            isActive
                                                ? 'bg-[var(--accent-secondary)] font-semibold text-[var(--text-on-accent)] shadow-[0_4px_12px_var(--accent-secondary-glow)]'
                                                : 'border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:border-[var(--border-control)] hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)]',
                                        )}
                                    >
                                        {city}
                                    </button>
                                );
                            })}
                        </div>
                    )}

                    {cinemas.length === 0 ? (
                        <Card>
                            <CardContent className="flex flex-col items-center justify-center py-14 text-center">
                                <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-[14px] bg-[var(--accent-secondary-soft)] text-[var(--accent-secondary-ink)]">
                                    <svg
                                        width="22"
                                        height="22"
                                        viewBox="0 0 24 24"
                                        fill="currentColor"
                                        aria-hidden="true"
                                    >
                                        <path d="M12 2.5a7 7 0 0 0-7 7c0 4.7 5.6 10.6 6.4 11.4a.85.85 0 0 0 1.2 0C13.4 20.1 19 14.2 19 9.5a7 7 0 0 0-7-7Zm0 9.6a2.6 2.6 0 1 1 0-5.2 2.6 2.6 0 0 1 0 5.2Z" />
                                    </svg>
                                </div>
                                <h2 className="font-display text-sm font-bold text-[var(--text-primary)]">
                                    Belum ada cabang bioskop aktif
                                </h2>
                                <p className="mt-1 max-w-sm text-xs leading-relaxed text-[var(--text-muted)]">
                                    Lokasi bioskop yang aktif akan tampil di
                                    sini setelah ditambahkan oleh Admin.
                                </p>
                            </CardContent>
                        </Card>
                    ) : (
                        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                            {cinemas.map((cinema) => {
                                const isCurrent =
                                    activeCinema?.id === cinema.id;

                                return (
                                    <Card
                                        key={cinema.id}
                                        className={cn(
                                            'flex flex-col transition-all duration-150 hover:border-[var(--border-control)]',
                                            isCurrent &&
                                                'border-[var(--accent-secondary-ink)] ring-2 ring-[var(--accent-secondary-soft)]',
                                        )}
                                    >
                                        <CardContent className="flex flex-1 flex-col pt-5 pb-5">
                                            <div className="flex items-start justify-between gap-3">
                                                <div className="flex min-w-0 items-start gap-3">
                                                    <div
                                                        className={cn(
                                                            'flex h-11 w-11 shrink-0 items-center justify-center rounded-[12px]',
                                                            isCurrent
                                                                ? 'bg-[var(--accent-secondary)] text-[var(--text-on-accent)] shadow-[0_6px_16px_var(--accent-secondary-glow)]'
                                                                : 'border border-[var(--border-subtle)] bg-[var(--bg-subtle)] text-[var(--text-primary)]',
                                                        )}
                                                    >
                                                        <svg
                                                            width="18"
                                                            height="18"
                                                            viewBox="0 0 24 24"
                                                            fill="currentColor"
                                                            aria-hidden="true"
                                                        >
                                                            <path d="M12 2.5a7 7 0 0 0-7 7c0 4.7 5.6 10.6 6.4 11.4a.85.85 0 0 0 1.2 0C13.4 20.1 19 14.2 19 9.5a7 7 0 0 0-7-7Zm0 9.6a2.6 2.6 0 1 1 0-5.2 2.6 2.6 0 0 1 0 5.2Z" />
                                                        </svg>
                                                    </div>

                                                    <div className="min-w-0">
                                                        <h2 className="truncate font-display text-[15px] font-bold text-[var(--text-primary)]">
                                                            {cinema.name}
                                                        </h2>
                                                        <p className="text-xs text-[var(--text-muted)]">
                                                            {cinema.city}
                                                        </p>
                                                    </div>
                                                </div>

                                                {isCurrent && (
                                                    <Badge
                                                        variant="blue"
                                                        className="shrink-0"
                                                    >
                                                        Lokasi Aktif
                                                    </Badge>
                                                )}
                                            </div>

                                            <p className="mt-4 text-xs leading-relaxed text-[var(--text-secondary)]">
                                                {cinema.address ??
                                                    'Alamat lengkap cabang bioskop tersedia di lokasi.'}
                                            </p>

                                            <div className="mt-4 flex flex-wrap items-center gap-2">
                                                <Badge
                                                    variant="neutral"
                                                    className="font-mono tabular-nums"
                                                >
                                                    {cinema.studios_count}{' '}
                                                    Studio
                                                </Badge>
                                                <Badge
                                                    variant="muted"
                                                    className="font-mono tabular-nums"
                                                >
                                                    {cinema.active_movies_count}{' '}
                                                    Film Tayang
                                                </Badge>
                                                <Badge variant="muted">
                                                    {cinema.timezone}
                                                </Badge>
                                            </div>

                                            <Form
                                                {...selectLocation.form()}
                                                className="mt-auto pt-5"
                                            >
                                                {({ processing, errors }) => (
                                                    <div className="space-y-2">
                                                        <input
                                                            type="hidden"
                                                            name="cinema_id"
                                                            value={cinema.id}
                                                        />
                                                        <Button
                                                            type="submit"
                                                            variant={
                                                                isCurrent
                                                                    ? 'accent'
                                                                    : 'primary'
                                                            }
                                                            isLoading={
                                                                processing
                                                            }
                                                            className="w-full"
                                                        >
                                                            {isAdminPreview
                                                                ? isCurrent
                                                                    ? 'Lihat Pratinjau Jadwal'
                                                                    : 'Pratinjau Lokasi Ini'
                                                                : isCurrent
                                                                  ? 'Lanjutkan ke Jadwal'
                                                                  : 'Pilih Lokasi Ini'}
                                                        </Button>
                                                        {errors.cinema_id && (
                                                            <p className="text-xs font-medium text-[var(--status-danger-text)]">
                                                                {
                                                                    errors.cinema_id
                                                                }
                                                            </p>
                                                        )}
                                                    </div>
                                                )}
                                            </Form>
                                        </CardContent>
                                    </Card>
                                );
                            })}
                        </div>
                    )}
                </div>
            </div>
        </AppShell>
    );
}
