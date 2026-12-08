import { useForm, usePage } from '@inertiajs/react';
import { useEffect, useMemo, useState, type FormEvent } from 'react';
import {
    store as storeShowtime,
    update as updateShowtime,
} from '@/actions/App/Http/Controllers/Admin/ShowtimeController';
import { Badge, Button, Drawer, Input, Select } from '@/components/ui';
import { formatCurrency } from '@/lib/format';
import type { SharedProps, ShowtimeStatus } from '@/types';
import {
    estimateLocalEndTime,
    type AdminShowtimeItem,
    type CinemaOption,
    type MovieOption,
} from './types';

export interface ShowtimeFormDrawerProps {
    open: boolean;
    onClose: () => void;
    editingShowtime: AdminShowtimeItem | null;
    cinemas: CinemaOption[];
    movies: MovieOption[];
    cleaningBufferMinutes: number;
}

export function ShowtimeFormDrawer({
    open,
    onClose,
    editingShowtime,
    cinemas,
    movies,
    cleaningBufferMinutes,
}: ShowtimeFormDrawerProps) {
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

    const [selectedCinemaId, setSelectedCinemaId] = useState<number>(
        firstCinemaWithStudio?.id ?? 0,
    );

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

    useEffect(() => {
        if (!open) {
            return;
        }

        form.clearErrors();

        if (editingShowtime) {
            setSelectedCinemaId(editingShowtime.studio.cinema_id);
            form.setData({
                movie_id: editingShowtime.movie_id,
                studio_id: editingShowtime.studio_id,
                show_date: editingShowtime.show_date,
                start_time: editingShowtime.start_time_local,
                regular_price: editingShowtime.regular_price,
                vip_price: editingShowtime.vip_price,
                status: editingShowtime.status,
            });
        } else {
            const defaultCinema = firstCinemaWithStudio;
            setSelectedCinemaId(defaultCinema?.id ?? 0);
            form.setData({
                movie_id: firstSchedulableMovie?.id ?? 0,
                studio_id: defaultCinema?.studios[0]?.id ?? 0,
                show_date: new Date().toISOString().slice(0, 10),
                start_time: '19:45',
                regular_price: 50000,
                vip_price: 85000,
                status: 'active',
            });
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [open, editingShowtime?.id]);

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

    const handleCinemaChange = (cinemaId: number) => {
        setSelectedCinemaId(cinemaId);
        const cinema = cinemas.find((item) => item.id === cinemaId);
        form.setData('studio_id', cinema?.studios[0]?.id ?? 0);
    };

    const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();

        if (editingShowtime) {
            form.put(updateShowtime.url(editingShowtime.id), {
                preserveScroll: true,
                onSuccess: () => onClose(),
            });

            return;
        }

        form.post(storeShowtime.url(), {
            preserveScroll: true,
            onSuccess: () => onClose(),
        });
    };

    const formId = 'admin-showtime-form';
    const hasStudioLock = Boolean(
        editingShowtime &&
        (editingShowtime.bookings_count > 0 ||
            editingShowtime.locked_seats_count > 0),
    );
    const hasMovieLock = Boolean(
        editingShowtime && editingShowtime.locked_seats_count > 0,
    );

    return (
        <Drawer
            open={open}
            onClose={onClose}
            size="lg"
            title={
                editingShowtime ? 'Edit Jadwal Tayang' : 'Tambah Jadwal Tayang'
            }
            description={`Hanya film Now Playing lengkap (sinopsis, durasi > 0, poster) yang dapat dijadwalkan aktif. Jeda bersih studio +${cleaningBufferMinutes} menit.`}
            footer={
                <>
                    <Button
                        variant="outline"
                        size="sm"
                        onClick={onClose}
                        disabled={form.processing}
                    >
                        Batal
                    </Button>
                    <Button
                        type="submit"
                        form={formId}
                        variant="primary"
                        size="sm"
                        isLoading={form.processing}
                    >
                        {editingShowtime ? 'Simpan Perubahan' : 'Simpan Jadwal'}
                    </Button>
                </>
            }
        >
            <form id={formId} onSubmit={handleSubmit} className="space-y-4">
                {form.errors.start_time && (
                    <div
                        role="alert"
                        className="rounded-[14px] border border-[var(--status-danger-border)] bg-[var(--status-danger-bg)] px-4 py-3 text-xs text-[var(--status-danger-text)]"
                    >
                        <p className="font-display font-bold">
                            Jadwal Bentrok / Anti-Overlap
                        </p>
                        <p className="mt-0.5 leading-5">
                            {form.errors.start_time}
                        </p>
                    </div>
                )}

                {(hasStudioLock || hasMovieLock) && (
                    <div className="rounded-[14px] border border-[var(--status-warning-border)] bg-[var(--status-warning-bg)] px-4 py-2.5 text-xs text-[var(--status-warning-text)]">
                        {hasMovieLock
                            ? 'Jadwal ini sudah memiliki kursi terkunci. Film, lokasi, dan studio dikunci demi integritas pesanan.'
                            : 'Jadwal ini sudah memiliki riwayat pemesanan. Lokasi dan studio dikunci untuk menjaga konsistensi data.'}
                    </div>
                )}

                <Select
                    label="Film"
                    value={String(form.data.movie_id)}
                    disabled={hasMovieLock}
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
                        disabled={hasStudioLock}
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
                        disabled={hasStudioLock}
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
                        className="font-mono tabular-nums"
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
                        className="font-mono tabular-nums"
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

                {estimatedEnd && (
                    <div className="flex flex-wrap items-center justify-between gap-2 rounded-[14px] border border-[var(--status-info-border)] bg-[var(--bg-elevated)] px-4 py-3 text-xs">
                        <div>
                            <p className="font-semibold text-[var(--text-primary)]">
                                Slot Waktu Terpakai (termasuk jeda bersih)
                            </p>
                            <p className="mt-0.5 font-mono text-[11px] text-[var(--text-secondary)] tabular-nums">
                                {form.data.show_date} · {form.data.start_time} –{' '}
                                {estimatedEnd} (
                                {selectedCinema?.timezone ?? 'Lokal'})
                            </p>
                        </div>
                        <Badge
                            variant="info"
                            className="font-mono tabular-nums"
                        >
                            +{cleaningBufferMinutes} mnt jeda
                        </Badge>
                    </div>
                )}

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
                        className="font-mono tabular-nums"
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
                        className="font-mono tabular-nums"
                        required
                    />
                </div>
            </form>
        </Drawer>
    );
}
