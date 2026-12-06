import { Head, Link, router, useForm, usePage } from '@inertiajs/react';
import { useMemo, useState, type FormEvent } from 'react';
import {
    destroy as destroyShowtime,
    index as showtimesIndex,
    store as storeShowtime,
    update as updateShowtime,
} from '@/actions/App/Http/Controllers/Admin/ShowtimeController';
import { AdminShell } from '@/components/admin/AdminShell';
import {
    Badge,
    Button,
    Card,
    CardContent,
    CardDescription,
    CardHeader,
    CardTitle,
    Input,
    Modal,
    Select,
} from '@/components/ui';
import { formatCurrency } from '@/lib/format';
import type { PaginatedData, SharedProps, ShowtimeStatus } from '@/types';

interface ShowtimeCinemaRef {
    id: number;
    name: string;
    city: string;
    timezone: string;
}

interface ShowtimeStudioRef {
    id: number;
    cinema_id: number;
    name: string;
    total_seats: number;
    cinema: ShowtimeCinemaRef;
}

interface ShowtimeMovieRef {
    id: number;
    title: string;
    duration_minutes: number | null;
    status: string;
    poster_url: string | null;
}

interface AdminShowtimeItem {
    id: number;
    movie_id: number;
    studio_id: number;
    show_date: string;
    starts_at: string;
    ends_at: string;
    start_time_local: string;
    end_time_local: string;
    cinema_timezone: string;
    regular_price: number;
    vip_price: number;
    status: ShowtimeStatus;
    locked_seats_count: number;
    bookings_count: number;
    can_delete: boolean;
    movie: ShowtimeMovieRef;
    studio: ShowtimeStudioRef;
}

interface CinemaOption {
    id: number;
    name: string;
    city: string;
    timezone: string;
    is_active: boolean;
    studios: Array<{
        id: number;
        cinema_id: number;
        name: string;
        total_seats: number;
        is_active: boolean;
    }>;
}

interface MovieOption {
    id: number;
    title: string;
    status: string;
    duration_minutes: number | null;
    poster_url: string | null;
    has_synopsis: boolean;
    has_poster: boolean;
    is_schedulable: boolean;
}

interface ShowtimesPageProps {
    showtimes: PaginatedData<AdminShowtimeItem>;
    cinemas: CinemaOption[];
    movies: MovieOption[];
    filters: {
        cinema_id: string;
        movie_id: string;
        show_date: string;
        status: string;
    };
    cleaningBufferMinutes: number;
    pendingVerificationsCount?: number;
}

function estimateLocalEndTime(
    startTime: string,
    durationMinutes: number | null,
    bufferMinutes: number,
): string | null {
    if (
        !/^\d{2}:\d{2}$/.test(startTime) ||
        !durationMinutes ||
        durationMinutes <= 0
    ) {
        return null;
    }

    const [hoursText, minutesText] = startTime.split(':');
    const totalMinutes =
        Number(hoursText) * 60 +
        Number(minutesText) +
        durationMinutes +
        bufferMinutes;
    const wrappedMinutes = ((totalMinutes % 1440) + 1440) % 1440;
    const endHour = String(Math.floor(wrappedMinutes / 60)).padStart(2, '0');
    const endMinute = String(wrappedMinutes % 60).padStart(2, '0');

    return `${endHour}:${endMinute}`;
}

export default function ShowtimesIndex({
    showtimes,
    cinemas,
    movies,
    filters,
    cleaningBufferMinutes,
    pendingVerificationsCount = 0,
}: ShowtimesPageProps) {
    const { props } = usePage<SharedProps>();
    const currency = props.currency;

    const firstSchedulableMovie = useMemo(
        () => movies.find((movie) => movie.is_schedulable) ?? movies[0] ?? null,
        [movies],
    );

    const firstCinemaWithStudio = useMemo(
        () => cinemas.find((cinema) => cinema.studios.length > 0) ?? null,
        [cinemas],
    );

    const [modalOpen, setModalOpen] = useState(false);
    const [editingShowtime, setEditingShowtime] =
        useState<AdminShowtimeItem | null>(null);
    const [selectedCinemaId, setSelectedCinemaId] = useState<number>(
        firstCinemaWithStudio?.id ?? 0,
    );

    const [deleteTarget, setDeleteTarget] = useState<AdminShowtimeItem | null>(
        null,
    );
    const [deleting, setDeleting] = useState(false);

    const [filterValues, setFilterValues] = useState(filters);

    const form = useForm<{
        movie_id: number;
        studio_id: number;
        show_date: string;
        start_time: string;
        regular_price: number;
        vip_price: number;
        status: ShowtimeStatus;
    }>({
        movie_id: firstSchedulableMovie?.id ?? 0,
        studio_id: firstCinemaWithStudio?.studios[0]?.id ?? 0,
        show_date: new Date().toISOString().slice(0, 10),
        start_time: '19:45',
        regular_price: 50000,
        vip_price: 85000,
        status: 'active',
    });

    const selectedCinema = useMemo(
        () => cinemas.find((cinema) => cinema.id === selectedCinemaId) ?? null,
        [cinemas, selectedCinemaId],
    );

    const selectedMovie = useMemo(
        () => movies.find((movie) => movie.id === form.data.movie_id) ?? null,
        [movies, form.data.movie_id],
    );

    const estimatedEnd = useMemo(
        () =>
            estimateLocalEndTime(
                form.data.start_time,
                selectedMovie?.duration_minutes ?? null,
                cleaningBufferMinutes,
            ),
        [
            form.data.start_time,
            selectedMovie?.duration_minutes,
            cleaningBufferMinutes,
        ],
    );

    const applyFilters = (nextFilters: typeof filterValues) => {
        setFilterValues(nextFilters);

        const query: Record<string, string> = {};
        if (nextFilters.cinema_id) {
            query.cinema_id = nextFilters.cinema_id;
        }
        if (nextFilters.movie_id) {
            query.movie_id = nextFilters.movie_id;
        }
        if (nextFilters.show_date) {
            query.show_date = nextFilters.show_date;
        }
        if (nextFilters.status) {
            query.status = nextFilters.status;
        }

        router.get(
            showtimesIndex.url({ query }),
            {},
            {
                preserveState: true,
                preserveScroll: true,
                replace: true,
            },
        );
    };

    const openCreateModal = () => {
        const defaultCinema = firstCinemaWithStudio;
        setEditingShowtime(null);
        setSelectedCinemaId(defaultCinema?.id ?? 0);
        form.clearErrors();
        form.setData({
            movie_id: firstSchedulableMovie?.id ?? 0,
            studio_id: defaultCinema?.studios[0]?.id ?? 0,
            show_date: new Date().toISOString().slice(0, 10),
            start_time: '19:45',
            regular_price: 50000,
            vip_price: 85000,
            status: 'active',
        });
        setModalOpen(true);
    };

    const openEditModal = (showtime: AdminShowtimeItem) => {
        setEditingShowtime(showtime);
        setSelectedCinemaId(showtime.studio.cinema_id);
        form.clearErrors();
        form.setData({
            movie_id: showtime.movie_id,
            studio_id: showtime.studio_id,
            show_date: showtime.show_date,
            start_time: showtime.start_time_local,
            regular_price: showtime.regular_price,
            vip_price: showtime.vip_price,
            status: showtime.status,
        });
        setModalOpen(true);
    };

    const handleCinemaChange = (cinemaId: number) => {
        setSelectedCinemaId(cinemaId);
        const cinema = cinemas.find((item) => item.id === cinemaId);
        form.setData('studio_id', cinema?.studios[0]?.id ?? 0);
    };

    const submitShowtime = (event: FormEvent) => {
        event.preventDefault();

        if (editingShowtime) {
            form.put(updateShowtime.url(editingShowtime.id), {
                preserveScroll: true,
                onSuccess: () => setModalOpen(false),
            });

            return;
        }

        form.post(storeShowtime.url(), {
            preserveScroll: true,
            onSuccess: () => setModalOpen(false),
        });
    };

    const confirmDelete = () => {
        if (!deleteTarget) {
            return;
        }

        setDeleting(true);

        router.delete(destroyShowtime.url(deleteTarget.id), {
            preserveScroll: true,
            onSuccess: () => setDeleteTarget(null),
            onFinish: () => setDeleting(false),
        });
    };

    return (
        <AdminShell
            title="Jadwal Tayang"
            subtitle={`Atur jadwal film per studio dengan tarif Reguler & VIP terpisah serta validasi anti-overlap (+${cleaningBufferMinutes} menit jeda bersih).`}
            activeNav="showtimes"
            pendingVerificationsCount={pendingVerificationsCount}
            actions={
                <Button
                    variant="primary"
                    size="sm"
                    onClick={openCreateModal}
                    disabled={!firstCinemaWithStudio || movies.length === 0}
                >
                    + Tambah Jadwal
                </Button>
            }
        >
            <Head title="Admin — Jadwal Tayang" />

            {/* Filter Bar */}
            <Card>
                <CardContent className="grid grid-cols-1 gap-3 pt-5 pb-5 sm:grid-cols-2 lg:grid-cols-5">
                    <Select
                        label="Lokasi Bioskop"
                        value={filterValues.cinema_id}
                        onChange={(event) =>
                            applyFilters({
                                ...filterValues,
                                cinema_id: event.target.value,
                            })
                        }
                    >
                        <option value="">Semua Lokasi</option>
                        {cinemas.map((cinema) => (
                            <option key={cinema.id} value={String(cinema.id)}>
                                {cinema.name}
                            </option>
                        ))}
                    </Select>

                    <Select
                        label="Film"
                        value={filterValues.movie_id}
                        onChange={(event) =>
                            applyFilters({
                                ...filterValues,
                                movie_id: event.target.value,
                            })
                        }
                    >
                        <option value="">Semua Film</option>
                        {movies.map((movie) => (
                            <option key={movie.id} value={String(movie.id)}>
                                {movie.title}
                            </option>
                        ))}
                    </Select>

                    <Input
                        type="date"
                        label="Tanggal Tayang"
                        value={filterValues.show_date}
                        onChange={(event) =>
                            applyFilters({
                                ...filterValues,
                                show_date: event.target.value,
                            })
                        }
                    />

                    <Select
                        label="Status"
                        value={filterValues.status}
                        onChange={(event) =>
                            applyFilters({
                                ...filterValues,
                                status: event.target.value,
                            })
                        }
                    >
                        <option value="">Semua Status</option>
                        <option value="active">Aktif</option>
                        <option value="cancelled">Dibatalkan</option>
                    </Select>

                    <div className="flex items-end">
                        <Button
                            variant="secondary"
                            size="md"
                            className="w-full"
                            onClick={() =>
                                applyFilters({
                                    cinema_id: '',
                                    movie_id: '',
                                    show_date: '',
                                    status: '',
                                })
                            }
                        >
                            Reset Filter
                        </Button>
                    </div>
                </CardContent>
            </Card>

            {/* Showtimes Table Card */}
            <Card>
                <CardHeader className="border-b border-[#EEF0F2] pb-4">
                    <div>
                        <CardTitle>Daftar Jadwal Tayang</CardTitle>
                        <CardDescription>
                            Menampilkan {showtimes.data.length} dari{' '}
                            {showtimes.total} jadwal tayang.
                        </CardDescription>
                    </div>
                </CardHeader>

                <CardContent className="pt-4">
                    {showtimes.data.length === 0 ? (
                        <div className="flex flex-col items-center justify-center rounded-[16px] border border-dashed border-[#E6E8EB] bg-[#F8F8F9] py-12 text-center">
                            <p className="text-sm font-semibold text-[#23262D]">
                                Tidak ada jadwal tayang ditemukan
                            </p>
                            <p className="mt-1 max-w-md text-xs text-[#8A8F98]">
                                Buat jadwal tayang baru untuk film berstatus Now
                                Playing yang sudah memiliki sinopsis, durasi,
                                dan poster.
                            </p>
                            <Button
                                variant="primary"
                                size="sm"
                                className="mt-4"
                                onClick={openCreateModal}
                                disabled={
                                    !firstCinemaWithStudio ||
                                    movies.length === 0
                                }
                            >
                                + Tambah Jadwal
                            </Button>
                        </div>
                    ) : (
                        <div className="space-y-3">
                            {showtimes.data.map((item) => (
                                <div
                                    key={item.id}
                                    className="flex flex-col justify-between gap-4 rounded-[16px] border border-[#EEF0F2] bg-[#F8F8F9] p-4 lg:flex-row lg:items-center"
                                >
                                    <div className="flex min-w-0 flex-1 items-start gap-3.5">
                                        <div className="flex h-14 w-10 shrink-0 items-center justify-center overflow-hidden rounded-[10px] bg-[#E8E9EC] text-xs font-bold text-[#6B7078]">
                                            {item.movie.poster_url ? (
                                                <img
                                                    src={item.movie.poster_url}
                                                    alt={item.movie.title}
                                                    className="h-full w-full object-cover"
                                                />
                                            ) : (
                                                item.movie.title
                                                    .slice(0, 2)
                                                    .toUpperCase()
                                            )}
                                        </div>

                                        <div className="min-w-0 flex-1 space-y-1">
                                            <div className="flex flex-wrap items-center gap-2">
                                                <h3 className="truncate text-sm font-bold text-[#23262D]">
                                                    {item.movie.title}
                                                </h3>
                                                <Badge
                                                    variant={
                                                        item.status === 'active'
                                                            ? 'blue'
                                                            : 'muted'
                                                    }
                                                >
                                                    {item.status === 'active'
                                                        ? 'Aktif'
                                                        : 'Dibatalkan'}
                                                </Badge>
                                                {item.locked_seats_count >
                                                    0 && (
                                                    <Badge variant="red">
                                                        {
                                                            item.locked_seats_count
                                                        }{' '}
                                                        kursi terkunci
                                                    </Badge>
                                                )}
                                            </div>

                                            <p className="text-xs text-[#6B7078]">
                                                <span className="font-semibold text-[#23262D]">
                                                    {item.studio.cinema.name}
                                                </span>{' '}
                                                · {item.studio.name} (
                                                {item.studio.total_seats} kursi)
                                                · {item.show_date} ·{' '}
                                                <span className="font-semibold text-[#23262D]">
                                                    {item.start_time_local} –{' '}
                                                    {item.end_time_local}
                                                </span>{' '}
                                                ({item.cinema_timezone})
                                            </p>

                                            <div className="flex flex-wrap items-center gap-3 text-[11px] text-[#8A8F98]">
                                                <span>
                                                    Reguler:{' '}
                                                    <strong className="text-[#23262D]">
                                                        {formatCurrency(
                                                            item.regular_price,
                                                            currency,
                                                        )}
                                                    </strong>
                                                </span>
                                                <span>
                                                    VIP:{' '}
                                                    <strong className="text-[#23262D]">
                                                        {formatCurrency(
                                                            item.vip_price,
                                                            currency,
                                                        )}
                                                    </strong>
                                                </span>
                                                {item.movie
                                                    .duration_minutes && (
                                                    <span>
                                                        Durasi{' '}
                                                        {
                                                            item.movie
                                                                .duration_minutes
                                                        }{' '}
                                                        mnt +{' '}
                                                        {cleaningBufferMinutes}{' '}
                                                        mnt jeda
                                                    </span>
                                                )}
                                            </div>
                                        </div>
                                    </div>

                                    <div className="flex flex-wrap items-center gap-2">
                                        <Button
                                            variant="outline"
                                            size="sm"
                                            onClick={() => openEditModal(item)}
                                        >
                                            Edit
                                        </Button>
                                        <Button
                                            variant="ghost"
                                            size="sm"
                                            disabled={!item.can_delete}
                                            title={
                                                item.can_delete
                                                    ? 'Hapus jadwal tayang'
                                                    : 'Jadwal memiliki kursi terkunci atau riwayat transaksi'
                                            }
                                            onClick={() =>
                                                setDeleteTarget(item)
                                            }
                                            className="text-[#C42D1E] hover:bg-[#FFF5F4] hover:text-[#B83225]"
                                        >
                                            Hapus
                                        </Button>
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}

                    {/* Pagination */}
                    {showtimes.last_page > 1 && (
                        <nav
                            aria-label="Navigasi halaman jadwal"
                            className="mt-5 flex flex-wrap items-center justify-end gap-1.5"
                        >
                            {showtimes.links.map((link, index) =>
                                link.url ? (
                                    <Link
                                        key={`${link.label}-${index}`}
                                        href={link.url}
                                        preserveScroll
                                        className={`inline-flex h-8 min-w-8 items-center justify-center rounded-[10px] px-2.5 text-xs font-medium transition-colors ${
                                            link.active
                                                ? 'bg-[#E8402F] text-white'
                                                : 'bg-[#F3F4F6] text-[#23262D] hover:bg-[#E8E9EC]'
                                        }`}
                                    >
                                        {link.label
                                            .replace('&laquo;', '«')
                                            .replace('&raquo;', '»')}
                                    </Link>
                                ) : (
                                    <span
                                        key={`${link.label}-${index}`}
                                        className="inline-flex h-8 min-w-8 items-center justify-center rounded-[10px] px-2.5 text-xs text-[#A9ADB5]"
                                    >
                                        {link.label
                                            .replace('&laquo;', '«')
                                            .replace('&raquo;', '»')}
                                    </span>
                                ),
                            )}
                        </nav>
                    )}
                </CardContent>
            </Card>

            {/* Showtime Create / Edit Modal */}
            <Modal
                open={modalOpen}
                onClose={() => setModalOpen(false)}
                title={
                    editingShowtime
                        ? 'Edit Jadwal Tayang'
                        : 'Tambah Jadwal Tayang'
                }
                description="Hanya film Now Playing dengan sinopsis, durasi > 0, dan poster yang dapat dijadwalkan aktif."
                size="lg"
            >
                <form onSubmit={submitShowtime} className="space-y-4">
                    <Select
                        label="Film"
                        value={String(form.data.movie_id)}
                        disabled={Boolean(
                            editingShowtime &&
                            editingShowtime.locked_seats_count > 0,
                        )}
                        onChange={(event) =>
                            form.setData('movie_id', Number(event.target.value))
                        }
                        error={form.errors.movie_id}
                        hint={
                            selectedMovie && !selectedMovie.is_schedulable
                                ? 'Film ini belum berstatus Now Playing atau belum melengkapi sinopsis, durasi, dan poster.'
                                : selectedMovie?.duration_minutes
                                  ? `Durasi ${selectedMovie.duration_minutes} menit + jeda pembersihan ${cleaningBufferMinutes} menit.`
                                  : undefined
                        }
                    >
                        {movies.map((movie) => (
                            <option key={movie.id} value={movie.id}>
                                {movie.title} (
                                {movie.is_schedulable
                                    ? `Siap · ${movie.duration_minutes} mnt`
                                    : `${movie.status} · belum lengkap`}
                                )
                            </option>
                        ))}
                    </Select>

                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                        <Select
                            label="Lokasi Bioskop"
                            value={String(selectedCinemaId)}
                            disabled={Boolean(
                                editingShowtime &&
                                (editingShowtime.bookings_count > 0 ||
                                    editingShowtime.locked_seats_count > 0),
                            )}
                            onChange={(event) =>
                                handleCinemaChange(Number(event.target.value))
                            }
                            hint={
                                selectedCinema
                                    ? `Timezone: ${selectedCinema.timezone}`
                                    : undefined
                            }
                        >
                            {cinemas.map((cinema) => (
                                <option key={cinema.id} value={cinema.id}>
                                    {cinema.name} ({cinema.city})
                                </option>
                            ))}
                        </Select>

                        <Select
                            label="Studio"
                            value={String(form.data.studio_id)}
                            disabled={Boolean(
                                editingShowtime &&
                                (editingShowtime.bookings_count > 0 ||
                                    editingShowtime.locked_seats_count > 0),
                            )}
                            onChange={(event) =>
                                form.setData(
                                    'studio_id',
                                    Number(event.target.value),
                                )
                            }
                            error={form.errors.studio_id}
                        >
                            {(selectedCinema?.studios ?? []).map((studio) => (
                                <option key={studio.id} value={studio.id}>
                                    {studio.name} ({studio.total_seats} kursi)
                                </option>
                            ))}
                        </Select>
                    </div>

                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                        <Input
                            type="date"
                            label="Tanggal Tayang (Lokal)"
                            value={form.data.show_date}
                            onChange={(event) =>
                                form.setData('show_date', event.target.value)
                            }
                            error={form.errors.show_date}
                            required
                        />

                        <Input
                            type="time"
                            label="Jam Mulai (Lokal)"
                            value={form.data.start_time}
                            onChange={(event) =>
                                form.setData('start_time', event.target.value)
                            }
                            error={form.errors.start_time}
                            hint={
                                estimatedEnd
                                    ? `Selesai slot (+jeda): ${estimatedEnd}`
                                    : undefined
                            }
                            required
                        />

                        <Select
                            label="Status Jadwal"
                            value={form.data.status}
                            onChange={(event) =>
                                form.setData(
                                    'status',
                                    event.target.value as ShowtimeStatus,
                                )
                            }
                            error={form.errors.status}
                        >
                            <option value="active">Aktif</option>
                            <option value="cancelled">Dibatalkan</option>
                        </Select>
                    </div>

                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                        <Input
                            type="number"
                            min={0}
                            step={1000}
                            label={`Tarif Kursi Reguler R1–R7 (${currency.code})`}
                            value={String(form.data.regular_price)}
                            onChange={(event) =>
                                form.setData(
                                    'regular_price',
                                    Number(event.target.value),
                                )
                            }
                            error={form.errors.regular_price}
                            hint={formatCurrency(
                                form.data.regular_price || 0,
                                currency,
                            )}
                            required
                        />

                        <Input
                            type="number"
                            min={0}
                            step={1000}
                            label={`Tarif Kursi VIP R8 (${currency.code})`}
                            value={String(form.data.vip_price)}
                            onChange={(event) =>
                                form.setData(
                                    'vip_price',
                                    Number(event.target.value),
                                )
                            }
                            error={form.errors.vip_price}
                            hint={formatCurrency(
                                form.data.vip_price || 0,
                                currency,
                            )}
                            required
                        />
                    </div>

                    <div className="flex items-center justify-end gap-2.5 pt-2">
                        <Button
                            variant="outline"
                            onClick={() => setModalOpen(false)}
                        >
                            Batal
                        </Button>
                        <Button
                            type="submit"
                            variant="primary"
                            isLoading={form.processing}
                        >
                            {editingShowtime
                                ? 'Simpan Perubahan'
                                : 'Simpan Jadwal'}
                        </Button>
                    </div>
                </form>
            </Modal>

            {/* Delete Showtime Modal */}
            <Modal
                open={deleteTarget !== null}
                onClose={() => !deleting && setDeleteTarget(null)}
                title="Hapus Jadwal Tayang?"
                description={
                    deleteTarget
                        ? `Jadwal "${deleteTarget.movie.title}" di ${deleteTarget.studio.cinema.name} · ${deleteTarget.studio.name} (${deleteTarget.show_date} ${deleteTarget.start_time_local}) akan dihapus permanen.`
                        : undefined
                }
                size="sm"
            >
                <div className="flex items-center justify-end gap-2.5">
                    <Button
                        variant="outline"
                        disabled={deleting}
                        onClick={() => setDeleteTarget(null)}
                    >
                        Batal
                    </Button>
                    <Button
                        variant="primary"
                        isLoading={deleting}
                        onClick={confirmDelete}
                    >
                        Ya, Hapus
                    </Button>
                </div>
            </Modal>
        </AdminShell>
    );
}
