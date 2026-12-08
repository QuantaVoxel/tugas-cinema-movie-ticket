import { useForm, usePage } from '@inertiajs/react';
import {
    useCallback,
    useEffect,
    useMemo,
    useState,
    type FormEvent,
} from 'react';
import {
    store as storeShowtime,
    update as updateShowtime,
} from '@/actions/App/Http/Controllers/Admin/ShowtimeController';
import {
    Badge,
    Button,
    Drawer,
    Input,
    Select,
    Tabs,
    type TabItem,
} from '@/components/ui';
import { formatCurrency } from '@/lib/format';
import { cn } from '@/lib/utils';
import type { SharedProps, ShowtimeStatus } from '@/types';
import { BatchScheduleForm } from './BatchScheduleForm';
import { getTodayLocalDateString } from './calendarUtils';
import {
    estimateLocalEndTime,
    type AdminShowtimeItem,
    type CinemaOption,
    type MovieOption,
    type ShowtimeDrawerMode,
    type ShowtimePrefill,
} from './types';

export interface ShowtimeFormDrawerProps {
    open: boolean;
    onClose: () => void;
    editingShowtime: AdminShowtimeItem | null;
    prefill?: ShowtimePrefill | null;
    cinemas: CinemaOption[];
    movies: MovieOption[];
    cleaningBufferMinutes: number;
    onRequestDelete?: (showtime: AdminShowtimeItem) => void;
}

const DRAWER_MODE_TABS: readonly TabItem<ShowtimeDrawerMode>[] = [
    { value: 'single', label: 'Jadwal Satuan' },
    { value: 'batch', label: 'Batch (Rentang Tanggal & Jam)' },
];

export function ShowtimeFormDrawer({
    open,
    onClose,
    editingShowtime,
    prefill,
    cinemas,
    movies,
    cleaningBufferMinutes,
    onRequestDelete,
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

    const [drawerMode, setDrawerMode] = useState<ShowtimeDrawerMode>('single');
    const [batchFooterState, setBatchFooterState] = useState({
        processing: false,
        validCount: 0,
        totalCount: 0,
        issueCount: 0,
        skipConflicts: true,
    });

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
        show_date: getTodayLocalDateString(),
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
            setDrawerMode('single');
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
            setDrawerMode(prefill?.mode ?? 'single');

            const matchedCinema = prefill?.cinemaId
                ? (cinemas.find(
                      (item) =>
                          item.id === prefill.cinemaId &&
                          item.studios.length > 0,
                  ) ?? firstCinemaWithStudio)
                : firstCinemaWithStudio;

            setSelectedCinemaId(matchedCinema?.id ?? 0);
            form.setData({
                movie_id: prefill?.movieId || firstSchedulableMovie?.id || 0,
                studio_id: matchedCinema?.studios[0]?.id ?? 0,
                show_date: prefill?.showDate || getTodayLocalDateString(),
                start_time: prefill?.startTime || '19:45',
                regular_price: 50000,
                vip_price: 85000,
                status: 'active',
            });
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [
        open,
        editingShowtime?.id,
        prefill?.mode,
        prefill?.showDate,
        prefill?.startTime,
        prefill?.cinemaId,
        prefill?.movieId,
    ]);

    const handleBatchFooterChange = useCallback(
        (state: {
            processing: boolean;
            validCount: number;
            totalCount: number;
            issueCount: number;
            skipConflicts: boolean;
        }) => {
            setBatchFooterState(state);
        },
        [],
    );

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

    const handleSingleSubmit = (event: FormEvent<HTMLFormElement>) => {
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

    const isBatchMode = !editingShowtime && drawerMode === 'batch';
    const singleFormId = 'admin-showtime-form';
    const batchFormId = 'admin-showtime-batch-form';

    const hasStudioLock = Boolean(
        editingShowtime &&
        (editingShowtime.bookings_count > 0 ||
            editingShowtime.locked_seats_count > 0),
    );
    const hasMovieLock = Boolean(
        editingShowtime && editingShowtime.locked_seats_count > 0,
    );

    const batchSaveBlockedByStrictConflicts =
        !batchFooterState.skipConflicts && batchFooterState.issueCount > 0;
    const isProcessing = isBatchMode
        ? batchFooterState.processing
        : form.processing;

    return (
        <Drawer
            open={open}
            onClose={onClose}
            size={isBatchMode ? 'xl' : 'lg'}
            className={cn(isBatchMode && 'sm:max-w-[1060px]')}
            bodyClassName={cn(
                isBatchMode &&
                    'flex min-h-0 flex-1 flex-col overflow-y-auto p-4 sm:p-5 md:overflow-hidden',
            )}
            footerClassName={cn(isBatchMode && 'justify-between')}
            title={
                editingShowtime
                    ? 'Edit Jadwal Tayang'
                    : isBatchMode
                      ? 'Buat Jadwal Tayang Batch'
                      : 'Tambah Jadwal Tayang'
            }
            description={`Hanya film Now Playing lengkap (sinopsis, durasi > 0, poster) yang dapat dijadwalkan aktif. Jeda bersih studio +${cleaningBufferMinutes} menit.`}
            headerExtra={
                !editingShowtime ? (
                    <Tabs
                        items={DRAWER_MODE_TABS}
                        value={drawerMode}
                        onChange={(nextMode) => setDrawerMode(nextMode)}
                        variant="segmented"
                        size="sm"
                        ariaLabel="Mode pembuatan jadwal"
                    />
                ) : undefined
            }
            footer={
                isBatchMode ? (
                    <>
                        <div className="text-xs text-[var(--text-secondary)]">
                            {batchFooterState.totalCount > 0 ? (
                                batchSaveBlockedByStrictConflicts ? (
                                    <span className="font-medium text-[var(--status-danger-text)]">
                                        {batchFooterState.issueCount} slot
                                        bermasalah. Aktifkan &ldquo;Lewati slot
                                        bentrok&rdquo; atau sesuaikan jam.
                                    </span>
                                ) : (
                                    <span>
                                        Siap menyimpan{' '}
                                        <strong className="font-mono font-bold text-[var(--text-primary)] tabular-nums">
                                            {batchFooterState.validCount}
                                        </strong>{' '}
                                        dari {batchFooterState.totalCount} slot
                                        kandidat.
                                    </span>
                                )
                            ) : (
                                <span>
                                    Atur rentang jadwal untuk melihat ringkasan
                                    slot.
                                </span>
                            )}
                        </div>
                        <div className="flex items-center gap-2.5">
                            <Button
                                variant="outline"
                                size="sm"
                                onClick={onClose}
                                disabled={isProcessing}
                            >
                                Batal
                            </Button>
                            <Button
                                type="submit"
                                form={batchFormId}
                                variant="primary"
                                size="sm"
                                isLoading={batchFooterState.processing}
                                disabled={batchFooterState.validCount === 0}
                            >
                                {batchFooterState.validCount > 0
                                    ? `Simpan ${batchFooterState.validCount} Jadwal Batch`
                                    : 'Simpan Jadwal Batch'}
                            </Button>
                        </div>
                    </>
                ) : (
                    <>
                        {editingShowtime && onRequestDelete && (
                            <Button
                                type="button"
                                variant="ghost"
                                size="sm"
                                disabled={
                                    !editingShowtime.can_delete || isProcessing
                                }
                                title={
                                    editingShowtime.can_delete
                                        ? 'Hapus jadwal tayang ini'
                                        : 'Jadwal memiliki kursi terkunci atau riwayat pemesanan'
                                }
                                onClick={() => {
                                    onClose();
                                    onRequestDelete(editingShowtime);
                                }}
                                className={cn(
                                    'mr-auto',
                                    editingShowtime.can_delete &&
                                        'text-[var(--status-danger-text)] hover:bg-[var(--status-danger-bg)] hover:text-[var(--status-danger-text)]',
                                )}
                            >
                                Hapus Jadwal
                            </Button>
                        )}
                        <Button
                            variant="outline"
                            size="sm"
                            onClick={onClose}
                            disabled={isProcessing}
                        >
                            Batal
                        </Button>
                        <Button
                            type="submit"
                            form={singleFormId}
                            variant="primary"
                            size="sm"
                            isLoading={form.processing}
                        >
                            {editingShowtime
                                ? 'Simpan Perubahan'
                                : 'Simpan Jadwal'}
                        </Button>
                    </>
                )
            }
        >
            {isBatchMode ? (
                <BatchScheduleForm
                    open={open}
                    formId={batchFormId}
                    cinemas={cinemas}
                    movies={movies}
                    cleaningBufferMinutes={cleaningBufferMinutes}
                    prefill={prefill}
                    onClose={onClose}
                    onFooterStateChange={handleBatchFooterChange}
                />
            ) : (
                <form
                    id={singleFormId}
                    onSubmit={handleSingleSubmit}
                    className="space-y-4"
                >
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
                                    {form.data.show_date} ·{' '}
                                    {form.data.start_time} – {estimatedEnd} (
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
            )}
        </Drawer>
    );
}
