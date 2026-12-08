import { useForm, useHttp, usePage } from '@inertiajs/react';
import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import {
    previewBatch as previewBatchAction,
    storeBatch as storeBatchAction,
} from '@/actions/App/Http/Controllers/Admin/ShowtimeController';
import {
    Badge,
    Button,
    Input,
    Select,
    Tabs,
    type TabItem,
} from '@/components/ui';
import { formatCurrency } from '@/lib/format';
import { cn } from '@/lib/utils';
import type { SharedProps, ShowtimeStatus } from '@/types';
import {
    DAY_OF_WEEK_OPTIONS,
    addDaysToDateString,
    formatReadableDate,
    getTodayLocalDateString,
} from './calendarUtils';
import type {
    BatchPreviewResponse,
    BatchPreviewSlot,
    BatchTimeMode,
    CinemaOption,
    MovieOption,
    ShowtimePrefill,
} from './types';

export interface BatchScheduleFormProps {
    open: boolean;
    formId: string;
    cinemas: CinemaOption[];
    movies: MovieOption[];
    cleaningBufferMinutes: number;
    prefill?: ShowtimePrefill | null;
    onClose: () => void;
    onFooterStateChange: (state: {
        processing: boolean;
        validCount: number;
        totalCount: number;
        issueCount: number;
        skipConflicts: boolean;
    }) => void;
}

interface BatchFormPayload {
    movie_id: number;
    studio_id: number;
    start_date: string;
    end_date: string;
    days_of_week: number[];
    time_mode: BatchTimeMode;
    range_start_time: string;
    range_end_time: string;
    extra_gap_minutes: number;
    start_times: string[];
    regular_price: number;
    vip_price: number;
    status: ShowtimeStatus;
    skip_conflicts: boolean;
}

const TIME_MODE_TABS: readonly TabItem<BatchTimeMode>[] = [
    { value: 'auto_range', label: 'Range Jam Otomatis' },
    { value: 'manual_times', label: 'Jam Manual / Preset' },
];

const MANUAL_PRESETS: Array<{ label: string; times: string[] }> = [
    {
        label: 'Prime Time (4 slot)',
        times: ['13:00', '16:00', '19:00', '21:30'],
    },
    {
        label: 'Full Day (5 slot)',
        times: ['10:30', '13:15', '16:00', '18:45', '21:30'],
    },
];

const ALL_DAYS = [0, 1, 2, 3, 4, 5, 6];
const WEEKDAYS = [1, 2, 3, 4, 5];
const WEEKENDS = [0, 6];

export function BatchScheduleForm({
    open,
    formId,
    cinemas,
    movies,
    cleaningBufferMinutes,
    prefill,
    onClose,
    onFooterStateChange,
}: BatchScheduleFormProps) {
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

    const resolveInitialCinema = () => {
        if (prefill?.cinemaId) {
            const matched = cinemas.find(
                (item) =>
                    item.id === prefill.cinemaId && item.studios.length > 0,
            );
            if (matched) {
                return matched;
            }
        }
        return firstCinemaWithStudio;
    };

    const [selectedCinemaId, setSelectedCinemaId] = useState<number>(
        () => resolveInitialCinema()?.id ?? 0,
    );
    const [manualTimeInput, setManualTimeInput] = useState<string>('14:00');
    const [previewResult, setPreviewResult] =
        useState<BatchPreviewResponse | null>(null);
    const [previewError, setPreviewError] = useState<string | null>(null);
    const previewSequenceRef = useRef(0);

    const defaultStartDate = prefill?.showDate || getTodayLocalDateString();

    const form = useForm<BatchFormPayload>({
        movie_id: prefill?.movieId || firstSchedulableMovie?.id || 0,
        studio_id: resolveInitialCinema()?.studios[0]?.id ?? 0,
        start_date: defaultStartDate,
        end_date: addDaysToDateString(defaultStartDate, 6),
        days_of_week: ALL_DAYS,
        time_mode: 'auto_range',
        range_start_time: prefill?.startTime || '10:00',
        range_end_time: '21:30',
        extra_gap_minutes: 0,
        start_times: ['13:00', '16:00', '19:00', '21:30'],
        regular_price: 50000,
        vip_price: 85000,
        status: 'active',
        skip_conflicts: true,
    });

    const previewHttp = useHttp<BatchFormPayload, BatchPreviewResponse>({
        ...form.data,
    });

    useEffect(() => {
        if (!open) {
            return;
        }

        const initialCinema = resolveInitialCinema();
        const initialDate = prefill?.showDate || getTodayLocalDateString();
        const initialMovieId =
            prefill?.movieId || firstSchedulableMovie?.id || 0;

        setSelectedCinemaId(initialCinema?.id ?? 0);
        setPreviewError(null);
        form.clearErrors();
        form.setData({
            movie_id: initialMovieId,
            studio_id: initialCinema?.studios[0]?.id ?? 0,
            start_date: initialDate,
            end_date: addDaysToDateString(initialDate, 6),
            days_of_week: ALL_DAYS,
            time_mode: 'auto_range',
            range_start_time: prefill?.startTime || '10:00',
            range_end_time: '21:30',
            extra_gap_minutes: 0,
            start_times: ['13:00', '16:00', '19:00', '21:30'],
            regular_price: 50000,
            vip_price: 85000,
            status: 'active',
            skip_conflicts: true,
        });
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [
        open,
        prefill?.showDate,
        prefill?.startTime,
        prefill?.cinemaId,
        prefill?.movieId,
    ]);

    const selectedCinema = useMemo(
        () => cinemas.find((cinema) => cinema.id === selectedCinemaId) ?? null,
        [cinemas, selectedCinemaId],
    );

    const selectedMovie = useMemo(
        () => movies.find((movie) => movie.id === form.data.movie_id) ?? null,
        [movies, form.data.movie_id],
    );

    const previewDependencyKey = JSON.stringify({
        movie_id: form.data.movie_id,
        studio_id: form.data.studio_id,
        start_date: form.data.start_date,
        end_date: form.data.end_date,
        days_of_week: form.data.days_of_week,
        time_mode: form.data.time_mode,
        range_start_time: form.data.range_start_time,
        range_end_time: form.data.range_end_time,
        extra_gap_minutes: form.data.extra_gap_minutes,
        start_times: form.data.start_times,
        regular_price: form.data.regular_price,
        vip_price: form.data.vip_price,
        status: form.data.status,
    });

    // Live Conflict Preview against server endpoint (debounced)
    useEffect(() => {
        if (!open) {
            return;
        }

        if (
            !form.data.movie_id ||
            !form.data.studio_id ||
            !form.data.start_date ||
            !form.data.end_date ||
            form.data.days_of_week.length === 0
        ) {
            setPreviewResult(null);
            return;
        }

        if (
            form.data.time_mode === 'auto_range' &&
            (!form.data.range_start_time || !form.data.range_end_time)
        ) {
            setPreviewResult(null);
            return;
        }

        if (
            form.data.time_mode === 'manual_times' &&
            form.data.start_times.length === 0
        ) {
            setPreviewResult(null);
            return;
        }

        const timer = window.setTimeout(() => {
            const currentSequence = ++previewSequenceRef.current;
            previewHttp.cancel();
            setPreviewError(null);

            const payloadSnapshot: BatchFormPayload = { ...form.data };
            previewHttp.transform(() => payloadSnapshot);
            previewHttp
                .post(previewBatchAction.url(), {
                    onSuccess: (response) => {
                        if (previewSequenceRef.current !== currentSequence) {
                            return;
                        }
                        setPreviewResult(response);
                        setPreviewError(null);
                    },
                    onError: (validationErrors) => {
                        if (previewSequenceRef.current !== currentSequence) {
                            return;
                        }
                        const firstError = Object.values(validationErrors)[0];
                        setPreviewResult(null);
                        setPreviewError(
                            typeof firstError === 'string'
                                ? firstError
                                : 'Periksa kembali parameter rentang jadwal batch.',
                        );
                    },
                    onHttpException: () => {
                        if (previewSequenceRef.current !== currentSequence) {
                            return;
                        }
                        setPreviewError(
                            'Gagal memuat pratinjau bentrok jadwal dari server.',
                        );
                        return false;
                    },
                    onNetworkError: () => {
                        if (previewSequenceRef.current !== currentSequence) {
                            return;
                        }
                        setPreviewError(
                            'Koneksi gagal saat mengecek bentrok jadwal.',
                        );
                        return false;
                    },
                })
                .catch(() => undefined);
        }, 280);

        return () => {
            window.clearTimeout(timer);
        };
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [open, previewDependencyKey]);

    useEffect(() => {
        onFooterStateChange({
            processing: form.processing,
            validCount: previewResult?.summary.valid_count ?? 0,
            totalCount: previewResult?.summary.total ?? 0,
            issueCount:
                (previewResult?.summary.conflict_count ?? 0) +
                (previewResult?.summary.past_count ?? 0),
            skipConflicts: form.data.skip_conflicts,
        });
    }, [
        form.processing,
        form.data.skip_conflicts,
        previewResult,
        onFooterStateChange,
    ]);

    const groupedSlots = useMemo(() => {
        if (!previewResult) {
            return [];
        }

        const map = new Map<string, BatchPreviewSlot[]>();
        for (const slot of previewResult.slots) {
            const list = map.get(slot.show_date);
            if (list) {
                list.push(slot);
            } else {
                map.set(slot.show_date, [slot]);
            }
        }

        return Array.from(map.entries());
    }, [previewResult]);

    const handleCinemaChange = (cinemaId: number) => {
        setSelectedCinemaId(cinemaId);
        const cinema = cinemas.find((item) => item.id === cinemaId);
        form.setData('studio_id', cinema?.studios[0]?.id ?? 0);
    };

    const toggleDayOfWeek = (dayValue: number) => {
        const exists = form.data.days_of_week.includes(dayValue);
        const nextDays = exists
            ? form.data.days_of_week.filter((d) => d !== dayValue)
            : [...form.data.days_of_week, dayValue];
        form.setData('days_of_week', nextDays);
    };

    const handleAddManualTime = () => {
        if (!/^\d{2}:\d{2}$/.test(manualTimeInput)) {
            return;
        }
        if (form.data.start_times.includes(manualTimeInput)) {
            return;
        }
        const next = [...form.data.start_times, manualTimeInput].sort();
        form.setData('start_times', next);
    };

    const handleRemoveManualTime = (timeToRemove: string) => {
        form.setData(
            'start_times',
            form.data.start_times.filter((t) => t !== timeToRemove),
        );
    };

    const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        form.post(storeBatchAction.url(), {
            preserveScroll: true,
            onSuccess: () => onClose(),
        });
    };

    const formErrors = form.errors as Record<string, string | undefined>;
    const topBatchError = formErrors.batch ?? formErrors.end_date ?? null;
    const movieDuration = selectedMovie?.duration_minutes ?? 0;
    const autoStepMinutes =
        movieDuration > 0
            ? movieDuration +
              cleaningBufferMinutes +
              (form.data.extra_gap_minutes || 0)
            : null;

    return (
        <form
            id={formId}
            onSubmit={handleSubmit}
            className="grid min-h-0 flex-1 grid-cols-1 gap-4 md:grid-cols-12"
        >
            {/* Kolom Kiri — Konfigurasi Rentang Jadwal & Jam */}
            <div className="scrollbar-thin space-y-3.5 md:col-span-7 md:min-h-0 md:overflow-y-auto md:pr-1.5">
                {topBatchError && (
                    <div
                        role="alert"
                        className="rounded-[12px] border border-[var(--status-danger-border)] bg-[var(--status-danger-bg)] px-3.5 py-2.5 text-xs text-[var(--status-danger-text)]"
                    >
                        <p className="font-display font-bold">
                            Batch Jadwal Ditolak
                        </p>
                        <p className="mt-0.5 leading-5">{topBatchError}</p>
                    </div>
                )}

                <Select
                    label="Film"
                    value={String(form.data.movie_id)}
                    onChange={(event) =>
                        form.setData('movie_id', Number(event.target.value))
                    }
                    error={formErrors.movie_id}
                    hint={
                        selectedMovie && !selectedMovie.is_schedulable
                            ? 'Film ini belum Now Playing atau metadata belum lengkap.'
                            : movieDuration > 0
                              ? `Durasi ${movieDuration} mnt + jeda bersih ${cleaningBufferMinutes} mnt.`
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

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <Select
                        label="Lokasi Bioskop"
                        value={String(selectedCinemaId)}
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
                        onChange={(event) =>
                            form.setData(
                                'studio_id',
                                Number(event.target.value),
                            )
                        }
                        error={formErrors.studio_id}
                    >
                        {(selectedCinema?.studios ?? []).map((studio) => (
                            <option key={studio.id} value={studio.id}>
                                {studio.name} ({studio.total_seats} kursi)
                            </option>
                        ))}
                    </Select>
                </div>

                {/* Rentang Tanggal + Hari Tayang */}
                <div className="space-y-3 rounded-[14px] border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-3.5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="font-display text-xs font-bold text-[var(--text-primary)]">
                            Rentang Tanggal (Range Jadwal)
                        </span>
                        <div className="flex flex-wrap items-center gap-1">
                            {[3, 7, 14, 30].map((days) => (
                                <button
                                    key={days}
                                    type="button"
                                    onClick={() =>
                                        form.setData(
                                            'end_date',
                                            addDaysToDateString(
                                                form.data.start_date,
                                                days - 1,
                                            ),
                                        )
                                    }
                                    className="cursor-pointer rounded-[7px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2 py-0.5 text-[10px] font-semibold text-[var(--text-secondary)] focus-ring transition-colors hover:border-[var(--border-control)] hover:text-[var(--text-primary)]"
                                >
                                    {days} Hari
                                </button>
                            ))}
                        </div>
                    </div>

                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                        <Input
                            type="date"
                            label="Tanggal Mulai"
                            value={form.data.start_date}
                            onChange={(event) =>
                                form.setData('start_date', event.target.value)
                            }
                            error={formErrors.start_date}
                            className="h-10 font-mono text-xs tabular-nums"
                            required
                        />
                        <Input
                            type="date"
                            label="Tanggal Selesai (maks 60 hari)"
                            value={form.data.end_date}
                            onChange={(event) =>
                                form.setData('end_date', event.target.value)
                            }
                            error={formErrors.end_date}
                            className="h-10 font-mono text-xs tabular-nums"
                            required
                        />
                    </div>

                    <div className="space-y-1.5">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                            <span className="text-xs font-medium text-[var(--text-primary)]">
                                Hari Tayang
                            </span>
                            <div className="flex items-center gap-1.5 text-[10px]">
                                <button
                                    type="button"
                                    onClick={() =>
                                        form.setData('days_of_week', ALL_DAYS)
                                    }
                                    className="cursor-pointer font-semibold text-[var(--accent-secondary-ink)] hover:underline"
                                >
                                    Semua
                                </button>
                                <span className="text-[var(--text-faint)]">
                                    ·
                                </span>
                                <button
                                    type="button"
                                    onClick={() =>
                                        form.setData('days_of_week', WEEKDAYS)
                                    }
                                    className="cursor-pointer font-semibold text-[var(--accent-secondary-ink)] hover:underline"
                                >
                                    Sen–Jum
                                </button>
                                <span className="text-[var(--text-faint)]">
                                    ·
                                </span>
                                <button
                                    type="button"
                                    onClick={() =>
                                        form.setData('days_of_week', WEEKENDS)
                                    }
                                    className="cursor-pointer font-semibold text-[var(--accent-secondary-ink)] hover:underline"
                                >
                                    Weekend
                                </button>
                            </div>
                        </div>

                        <div className="grid grid-cols-7 gap-1.5">
                            {DAY_OF_WEEK_OPTIONS.map((day) => {
                                const selected =
                                    form.data.days_of_week.includes(day.value);

                                return (
                                    <button
                                        key={day.value}
                                        type="button"
                                        aria-pressed={selected}
                                        onClick={() =>
                                            toggleDayOfWeek(day.value)
                                        }
                                        className={cn(
                                            'cursor-pointer rounded-[9px] border py-1.5 text-center text-[11px] font-semibold focus-ring transition-colors',
                                            selected
                                                ? 'border-[var(--accent-secondary-ink)] bg-[var(--accent-secondary)] text-[var(--text-on-accent)]'
                                                : 'border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-muted)] hover:border-[var(--border-control)] hover:text-[var(--text-primary)]',
                                        )}
                                    >
                                        {day.shortLabel}
                                    </button>
                                );
                            })}
                        </div>
                        {formErrors.days_of_week && (
                            <p className="text-xs font-medium text-[var(--status-danger-text)]">
                                {formErrors.days_of_week}
                            </p>
                        )}
                    </div>
                </div>

                {/* Mode Jam Tayang */}
                <div className="space-y-3 rounded-[14px] border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-3.5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="font-display text-xs font-bold text-[var(--text-primary)]">
                            Pengaturan Jam Tayang (Range Jam)
                        </span>
                        <Tabs
                            items={TIME_MODE_TABS}
                            value={form.data.time_mode}
                            onChange={(mode) => form.setData('time_mode', mode)}
                            variant="segmented"
                            size="sm"
                            ariaLabel="Mode jam batch"
                        />
                    </div>

                    {form.data.time_mode === 'auto_range' ? (
                        <div className="space-y-2.5">
                            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                                <Input
                                    type="time"
                                    label="Jam Mulai Awal"
                                    value={form.data.range_start_time}
                                    onChange={(event) =>
                                        form.setData(
                                            'range_start_time',
                                            event.target.value,
                                        )
                                    }
                                    error={formErrors.range_start_time}
                                    className="h-10 font-mono text-xs tabular-nums"
                                    required
                                />
                                <Input
                                    type="time"
                                    label="Batas Jam Mulai Akhir"
                                    value={form.data.range_end_time}
                                    onChange={(event) =>
                                        form.setData(
                                            'range_end_time',
                                            event.target.value,
                                        )
                                    }
                                    error={formErrors.range_end_time}
                                    className="h-10 font-mono text-xs tabular-nums"
                                    required
                                />
                                <Input
                                    type="number"
                                    min={0}
                                    max={240}
                                    step={5}
                                    label="Jeda Tambahan (mnt)"
                                    value={String(form.data.extra_gap_minutes)}
                                    onChange={(event) =>
                                        form.setData(
                                            'extra_gap_minutes',
                                            Math.max(
                                                0,
                                                Number(event.target.value) || 0,
                                            ),
                                        )
                                    }
                                    error={formErrors.extra_gap_minutes}
                                    className="h-10 font-mono text-xs tabular-nums"
                                />
                            </div>

                            {autoStepMinutes !== null && (
                                <p className="rounded-[9px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-2 text-[11px] text-[var(--text-secondary)]">
                                    Interval otomatis per slot:{' '}
                                    <strong className="font-mono text-[var(--text-primary)] tabular-nums">
                                        {autoStepMinutes} menit
                                    </strong>{' '}
                                    ({movieDuration} mnt film +{' '}
                                    {cleaningBufferMinutes} mnt bersih +{' '}
                                    {form.data.extra_gap_minutes || 0} mnt
                                    tambahan).
                                </p>
                            )}
                        </div>
                    ) : (
                        <div className="space-y-2.5">
                            <div className="flex flex-wrap items-end gap-2">
                                <Input
                                    type="time"
                                    label="Tambah Jam Mulai (Lokal)"
                                    value={manualTimeInput}
                                    onChange={(event) =>
                                        setManualTimeInput(event.target.value)
                                    }
                                    containerClassName="w-36"
                                    className="h-9 font-mono text-xs tabular-nums"
                                />
                                <Button
                                    type="button"
                                    variant="outline"
                                    size="sm"
                                    onClick={handleAddManualTime}
                                >
                                    + Tambah Jam
                                </Button>

                                <div className="flex flex-wrap items-center gap-1.5 sm:ml-auto">
                                    {MANUAL_PRESETS.map((preset) => (
                                        <button
                                            key={preset.label}
                                            type="button"
                                            onClick={() =>
                                                form.setData(
                                                    'start_times',
                                                    preset.times,
                                                )
                                            }
                                            className="cursor-pointer rounded-[8px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 py-1 text-[10px] font-semibold text-[var(--text-secondary)] focus-ring transition-colors hover:border-[var(--border-control)] hover:text-[var(--text-primary)]"
                                        >
                                            {preset.label}
                                        </button>
                                    ))}
                                </div>
                            </div>

                            <div className="flex flex-wrap gap-1.5">
                                {form.data.start_times.map((time) => (
                                    <span
                                        key={time}
                                        className="inline-flex items-center gap-1.5 rounded-[8px] border border-[var(--status-info-border)] bg-[var(--status-info-bg)] px-2.5 py-1 font-mono text-xs font-semibold text-[var(--status-info-text)] tabular-nums"
                                    >
                                        {time}
                                        <button
                                            type="button"
                                            aria-label={`Hapus jam ${time}`}
                                            onClick={() =>
                                                handleRemoveManualTime(time)
                                            }
                                            className="cursor-pointer rounded text-[var(--text-muted)] hover:text-[var(--status-danger-text)]"
                                        >
                                            ×
                                        </button>
                                    </span>
                                ))}
                                {form.data.start_times.length === 0 && (
                                    <span className="text-xs text-[var(--text-muted)]">
                                        Belum ada jam tayang. Tambahkan minimal
                                        1 jam.
                                    </span>
                                )}
                            </div>

                            {formErrors.start_times && (
                                <p className="text-xs font-medium text-[var(--status-danger-text)]">
                                    {formErrors.start_times}
                                </p>
                            )}
                        </div>
                    )}
                </div>

                {/* Tarif & Opsi Simpan */}
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                    <Input
                        type="number"
                        min={0}
                        step={1000}
                        label={`Tarif Reguler (${currency.code})`}
                        value={String(form.data.regular_price)}
                        onChange={(event) =>
                            form.setData(
                                'regular_price',
                                Number(event.target.value),
                            )
                        }
                        error={formErrors.regular_price}
                        hint={formatCurrency(
                            form.data.regular_price || 0,
                            currency,
                        )}
                        className="h-10 font-mono text-xs tabular-nums"
                        required
                    />
                    <Input
                        type="number"
                        min={0}
                        step={1000}
                        label={`Tarif VIP (${currency.code})`}
                        value={String(form.data.vip_price)}
                        onChange={(event) =>
                            form.setData(
                                'vip_price',
                                Number(event.target.value),
                            )
                        }
                        error={formErrors.vip_price}
                        hint={formatCurrency(
                            form.data.vip_price || 0,
                            currency,
                        )}
                        className="h-10 font-mono text-xs tabular-nums"
                        required
                    />
                    <Select
                        label="Status"
                        value={form.data.status}
                        onChange={(event) =>
                            form.setData(
                                'status',
                                event.target.value as ShowtimeStatus,
                            )
                        }
                        error={formErrors.status}
                        className="h-10 text-xs"
                    >
                        <option value="active">Aktif</option>
                        <option value="cancelled">Dibatalkan</option>
                    </Select>
                </div>

                <label className="flex cursor-pointer items-start gap-2.5 rounded-[12px] border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3.5 py-2.5 text-xs text-[var(--text-primary)]">
                    <input
                        type="checkbox"
                        checked={form.data.skip_conflicts}
                        onChange={(event) =>
                            form.setData('skip_conflicts', event.target.checked)
                        }
                        className="mt-0.5 h-4 w-4 accent-[var(--accent-secondary)]"
                    />
                    <span>
                        <strong className="font-semibold">
                            Lewati slot yang bentrok atau sudah lewat
                        </strong>
                        <span className="mt-0.5 block text-[11px] text-[var(--text-muted)]">
                            Hanya slot berstatus Siap (valid) yang akan disimpan
                            ke database secara atomik.
                        </span>
                    </span>
                </label>
            </div>

            {/* Kolom Kanan — Live Conflict Preview */}
            <aside
                aria-label="Live Conflict Preview"
                className="flex min-h-[260px] flex-col overflow-hidden rounded-[16px] border border-[var(--border-subtle)] bg-[var(--bg-elevated)] md:col-span-5 md:min-h-0"
            >
                <div className="shrink-0 space-y-2 border-b border-[var(--border-subtle)] bg-[var(--bg-surface)] px-4 py-3">
                    <div className="flex items-center justify-between gap-2">
                        <div>
                            <h3 className="font-display text-xs font-bold text-[var(--text-primary)]">
                                Live Conflict Preview
                            </h3>
                            <p className="text-[11px] text-[var(--text-muted)]">
                                Cek jeda bersih +{cleaningBufferMinutes} mnt
                                &amp;{' '}
                                {previewResult?.cinema_timezone ??
                                    selectedCinema?.timezone ??
                                    'Timezone lokal'}
                            </p>
                        </div>

                        {previewHttp.processing && (
                            <span className="inline-flex items-center gap-1.5 rounded-full bg-[var(--status-info-bg)] px-2 py-0.5 text-[10px] font-semibold text-[var(--status-info-text)]">
                                <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-current" />
                                Mengecek...
                            </span>
                        )}
                    </div>

                    {previewResult && (
                        <div className="flex flex-wrap items-center gap-1.5">
                            <Badge
                                variant="neutral"
                                className="font-mono tabular-nums"
                            >
                                Total {previewResult.summary.total}
                            </Badge>
                            <Badge
                                variant="success"
                                className="font-mono tabular-nums"
                            >
                                {previewResult.summary.valid_count} Siap
                            </Badge>
                            {previewResult.summary.conflict_count > 0 && (
                                <Badge
                                    variant="danger"
                                    className="font-mono tabular-nums"
                                >
                                    {previewResult.summary.conflict_count}{' '}
                                    Bentrok
                                </Badge>
                            )}
                            {previewResult.summary.past_count > 0 && (
                                <Badge
                                    variant="warning"
                                    className="font-mono tabular-nums"
                                >
                                    {previewResult.summary.past_count} Lewat
                                </Badge>
                            )}
                        </div>
                    )}
                </div>

                <div className="scrollbar-thin min-h-0 flex-1 space-y-3 overflow-y-auto p-3.5">
                    {previewError ? (
                        <div
                            role="alert"
                            className="rounded-[12px] border border-[var(--status-danger-border)] bg-[var(--status-danger-bg)] p-3 text-xs text-[var(--status-danger-text)]"
                        >
                            {previewError}
                        </div>
                    ) : !previewResult ? (
                        <div className="flex h-full min-h-[160px] items-center justify-center p-4 text-center text-xs text-[var(--text-muted)]">
                            Pilih film, studio, rentang tanggal, dan jam untuk
                            melihat pratinjau slot.
                        </div>
                    ) : previewResult.slots.length === 0 ? (
                        <div className="flex h-full min-h-[160px] items-center justify-center p-4 text-center text-xs text-[var(--text-muted)]">
                            Tidak ada slot kandidat yang terbentuk pada rentang
                            waktu tersebut.
                        </div>
                    ) : (
                        groupedSlots.map(([dateString, daySlots]) => {
                            const validInDay = daySlots.filter(
                                (s) => s.status_check === 'valid',
                            ).length;

                            return (
                                <div
                                    key={dateString}
                                    className="space-y-1.5 rounded-[12px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-2.5"
                                >
                                    <div className="flex items-center justify-between gap-2 border-b border-[var(--border-subtle)] pb-1.5">
                                        <span className="font-display text-[11px] font-bold text-[var(--text-primary)]">
                                            {formatReadableDate(dateString)}
                                        </span>
                                        <span className="font-mono text-[10px] text-[var(--text-muted)] tabular-nums">
                                            {validInDay}/{daySlots.length} siap
                                        </span>
                                    </div>

                                    <div className="space-y-1.5">
                                        {daySlots.map((slot) => {
                                            const isValid =
                                                slot.status_check === 'valid';
                                            const isConflict =
                                                slot.status_check ===
                                                'conflict';

                                            return (
                                                <div
                                                    key={`${slot.show_date}-${slot.start_time}`}
                                                    className={cn(
                                                        'rounded-[9px] border px-2.5 py-1.5 text-[11px]',
                                                        isValid
                                                            ? 'border-[var(--status-success-border)] bg-[var(--status-success-bg)]/55'
                                                            : isConflict
                                                              ? 'border-[var(--status-danger-border)] bg-[var(--status-danger-bg)]/65'
                                                              : 'border-[var(--status-warning-border)] bg-[var(--status-warning-bg)]/65',
                                                    )}
                                                >
                                                    <div className="flex items-center justify-between gap-2">
                                                        <span className="font-mono font-bold text-[var(--text-primary)] tabular-nums">
                                                            {slot.start_time} –{' '}
                                                            {slot.end_time}
                                                        </span>
                                                        <Badge
                                                            variant={
                                                                isValid
                                                                    ? 'success'
                                                                    : isConflict
                                                                      ? 'danger'
                                                                      : 'warning'
                                                            }
                                                            className="px-1.5 py-0.5 text-[9px]"
                                                        >
                                                            {isValid
                                                                ? 'Siap'
                                                                : isConflict
                                                                  ? 'Bentrok'
                                                                  : 'Lewat'}
                                                        </Badge>
                                                    </div>
                                                    {slot.reason && (
                                                        <p className="mt-1 text-[10px] leading-snug text-[var(--text-secondary)]">
                                                            {slot.reason}
                                                        </p>
                                                    )}
                                                </div>
                                            );
                                        })}
                                    </div>
                                </div>
                            );
                        })
                    )}
                </div>
            </aside>
        </form>
    );
}
