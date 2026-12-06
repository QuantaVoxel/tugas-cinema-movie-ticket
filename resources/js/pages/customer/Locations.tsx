import { Form, Head, router, usePage } from '@inertiajs/react';
import { useState } from 'react';
import {
    index as locationsIndex,
    select as selectLocation,
} from '@/actions/App/Http/Controllers/Customer/LocationController';
import { AppShell } from '@/components/cinema';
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
                <header className="flex flex-wrap items-center justify-between gap-4 border-b border-[#EEF0F2] bg-white px-6 py-4 sm:px-8">
                    <div>
                        <p className="text-[11px] text-[#8A8F98]">
                            cabang bioskop aktif
                        </p>
                        <h1 className="text-xl leading-7 text-[#23262D]">
                            <span className="font-bold">Pilih</span>{' '}
                            <span className="font-normal text-[#6B7078]">
                                Lokasi Bioskop
                            </span>
                        </h1>
                    </div>

                    {activeCinema && (
                        <div className="inline-flex h-9 items-center gap-2 rounded-[12px] bg-[#6DBFE6]/15 px-3.5 text-xs font-semibold text-[#1D7FA8]">
                            <span
                                aria-hidden="true"
                                className="h-2 w-2 rounded-full bg-[#3FA9D8]"
                            />
                            <span>Aktif: {activeCinema.name}</span>
                        </div>
                    )}
                </header>

                <div className="flex-1 space-y-5 bg-[#F8F8F9] px-6 py-5 sm:px-8">
                    {cities.length > 1 && (
                        <div className="flex flex-wrap items-center gap-2">
                            <span className="text-[11px] font-medium text-[#8A8F98]">
                                Kota:
                            </span>
                            <button
                                type="button"
                                onClick={() => handleCityFilter('')}
                                className={cn(
                                    'h-8 cursor-pointer rounded-[10px] px-3 text-xs font-semibold transition-colors',
                                    selectedCity === ''
                                        ? 'bg-[#23262D] text-white'
                                        : 'bg-white text-[#6B7078] hover:bg-[#F3F4F6]',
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
                                            'h-8 cursor-pointer rounded-[10px] px-3 text-xs font-semibold transition-colors',
                                            isActive
                                                ? 'bg-[#3FA9D8] text-white shadow-[0_4px_12px_rgba(109,191,230,0.3)]'
                                                : 'bg-white text-[#6B7078] hover:bg-[#F3F4F6]',
                                        )}
                                    >
                                        {city}
                                    </button>
                                );
                            })}
                        </div>
                    )}

                    {cinemas.length === 0 ? (
                        <Card className="bg-white">
                            <CardContent className="flex flex-col items-center justify-center py-14 text-center">
                                <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-[14px] bg-[#6DBFE6]/18 text-[#1D7FA8]">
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
                                <h2 className="text-sm font-bold text-[#23262D]">
                                    Belum ada cabang bioskop aktif
                                </h2>
                                <p className="mt-1 max-w-sm text-xs leading-relaxed text-[#8A8F98]">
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
                                            'flex flex-col bg-white',
                                            isCurrent &&
                                                'border-[#6DBFE6] ring-2 ring-[#6DBFE6]/25',
                                        )}
                                    >
                                        <CardContent className="flex flex-1 flex-col pt-5 pb-5">
                                            <div className="flex items-start justify-between gap-3">
                                                <div className="flex items-start gap-3">
                                                    <div
                                                        className={cn(
                                                            'flex h-11 w-11 shrink-0 items-center justify-center rounded-[12px]',
                                                            isCurrent
                                                                ? 'bg-[#6DBFE6] text-white shadow-[0_6px_14px_rgba(109,191,230,0.35)]'
                                                                : 'bg-[#F3F4F6] text-[#2B2E35]',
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

                                                    <div>
                                                        <h2 className="text-[15px] font-bold text-[#23262D]">
                                                            {cinema.name}
                                                        </h2>
                                                        <p className="text-xs text-[#8A8F98]">
                                                            {cinema.city}
                                                        </p>
                                                    </div>
                                                </div>

                                                {isCurrent && (
                                                    <Badge variant="blue">
                                                        Lokasi Aktif
                                                    </Badge>
                                                )}
                                            </div>

                                            <p className="mt-4 text-xs leading-relaxed text-[#6B7078]">
                                                {cinema.address ??
                                                    'Alamat lengkap cabang bioskop tersedia di lokasi.'}
                                            </p>

                                            <div className="mt-4 flex flex-wrap items-center gap-2">
                                                <Badge variant="neutral">
                                                    {cinema.studios_count}{' '}
                                                    Studio
                                                </Badge>
                                                <Badge variant="muted">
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
                                                            {isCurrent
                                                                ? 'Lanjutkan ke Jadwal'
                                                                : 'Pilih Lokasi Ini'}
                                                        </Button>
                                                        {errors.cinema_id && (
                                                            <p className="text-xs font-medium text-[#B83225]">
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
