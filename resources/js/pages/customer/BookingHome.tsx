import { Head, router, useForm, usePage } from '@inertiajs/react';
import { useEffect, useMemo, useState } from 'react';
import { store as storeBooking } from '@/actions/App/Http/Controllers/Customer/BookingController';
import {
    AdminPreviewBanner,
    AppShell,
    DatePicker,
    Header,
    MovieDetailPanel,
    SeatMap,
    TrailerModal,
} from '@/components/cinema';
import { formatCurrency } from '@/lib/format';
import { cn } from '@/lib/utils';
import { home, login } from '@/routes';
import type { BookingHomeProps, SeatItem, SharedProps } from '@/types';

const PENDING_SEATS_STORAGE_PREFIX = 'cinema-ticket:pending-seats:';

function readSavedSeatsForShowtime(showtimeId: number): string[] {
    if (typeof window === 'undefined') {
        return [];
    }

    try {
        const raw = window.sessionStorage.getItem(
            `${PENDING_SEATS_STORAGE_PREFIX}${showtimeId}`,
        );
        if (!raw) {
            return [];
        }

        const parsed: unknown = JSON.parse(raw);

        return Array.isArray(parsed)
            ? parsed.filter((item): item is string => typeof item === 'string')
            : [];
    } catch {
        return [];
    }
}

function writeSavedSeatsForShowtime(
    showtimeId: number,
    seatCodes: string[],
): void {
    if (typeof window === 'undefined') {
        return;
    }

    try {
        window.sessionStorage.setItem(
            `${PENDING_SEATS_STORAGE_PREFIX}${showtimeId}`,
            JSON.stringify(seatCodes),
        );
    } catch {
        // Ignore storage quota or private-browsing errors
    }
}

function clearSavedSeatsForShowtime(showtimeId: number): void {
    if (typeof window === 'undefined') {
        return;
    }

    try {
        window.sessionStorage.removeItem(
            `${PENDING_SEATS_STORAGE_PREFIX}${showtimeId}`,
        );
    } catch {
        // Ignore storage errors
    }
}

export default function BookingHome({
    cinemas,
    activeCinema,
    movies,
    activeMovie,
    dateChips,
    todayLabel,
    showtimesForDate,
    activeShowtime,
    seatMap,
}: BookingHomeProps) {
    const { props } = usePage<SharedProps>();
    const authUser = props.auth?.user ?? null;
    const isAdminPreview = authUser?.role === 'admin';
    const currency = props.currency;
    const flashError = props.flash?.error ?? null;
    const flashSuccess = props.flash?.success ?? null;

    const [selectedSeatCodes, setSelectedSeatCodes] = useState<string[]>([]);
    const [isTransitioning, setIsTransitioning] = useState(false);
    const [trailerOpen, setTrailerOpen] = useState(false);
    const [notice, setNotice] = useState<string | null>(null);

    const checkoutForm = useForm<{
        showtime_id: number;
        seat_ids: number[];
    }>({
        showtime_id: activeShowtime?.id ?? 0,
        seat_ids: [],
    });

    const activeDate = useMemo(
        () => dateChips.find((chip) => chip.is_active)?.date ?? '',
        [dateChips],
    );

    const seatLookup = useMemo(() => {
        const map = new Map<string, SeatItem>();
        for (const row of seatMap) {
            for (const seat of row.left) {
                map.set(seat.id, seat);
            }
            for (const seat of row.right) {
                map.set(seat.id, seat);
            }
        }
        return map;
    }, [seatMap]);

    // Restore guest's pending seat codes once after login for the same showtime,
    // and clear invalid/non-available seats whenever showtime or seatMap updates.
    useEffect(() => {
        if (!activeShowtime || isAdminPreview) {
            setSelectedSeatCodes([]);
            return;
        }

        const saved = readSavedSeatsForShowtime(activeShowtime.id);
        if (saved.length > 0 && authUser) {
            const validSaved = saved
                .filter((code) => seatLookup.get(code)?.state === 'available')
                .slice(0, activeShowtime.max_seats_per_booking);
            clearSavedSeatsForShowtime(activeShowtime.id);
            setSelectedSeatCodes(validSaved);
            return;
        }

        setSelectedSeatCodes((prev) =>
            prev.filter((code) => seatLookup.get(code)?.state === 'available'),
        );
    }, [activeShowtime?.id, isAdminPreview]);

    useEffect(() => {
        setSelectedSeatCodes((prev) => {
            const filtered = prev.filter(
                (code) => seatLookup.get(code)?.state === 'available',
            );
            return filtered.length === prev.length ? prev : filtered;
        });
    }, [seatLookup]);

    const selectedSeats = useMemo(
        () =>
            selectedSeatCodes
                .map((code) => seatLookup.get(code))
                .filter(
                    (seat): seat is SeatItem =>
                        seat !== undefined && seat.state === 'available',
                ),
        [selectedSeatCodes, seatLookup],
    );

    const maxSeatsPerBooking = activeShowtime?.max_seats_per_booking ?? 6;

    const navigateSchedule = (query: {
        cinema?: number;
        movie?: number;
        date?: string;
        showtime?: number;
    }) => {
        setNotice(null);
        setSelectedSeatCodes([]);

        const cleanQuery: Record<string, string | number> = {};
        if (query.cinema !== undefined) {
            cleanQuery.cinema = query.cinema;
        }
        if (query.movie !== undefined) {
            cleanQuery.movie = query.movie;
        }
        if (query.date !== undefined && query.date !== '') {
            cleanQuery.date = query.date;
        }
        if (query.showtime !== undefined) {
            cleanQuery.showtime = query.showtime;
        }

        router.get(
            home.url({ query: cleanQuery }),
            {},
            {
                preserveScroll: true,
                onStart: () => setIsTransitioning(true),
                onFinish: () => setIsTransitioning(false),
            },
        );
    };

    const handleSelectCinema = (cinemaId: number) => {
        if (cinemaId === activeCinema?.id) {
            return;
        }
        navigateSchedule({ cinema: cinemaId });
    };

    const handleSelectMovie = (movieId: number) => {
        if (movieId === activeMovie?.id) {
            return;
        }
        navigateSchedule({
            cinema: activeCinema?.id,
            movie: movieId,
        });
    };

    const handleSelectDate = (date: string) => {
        if (date === activeDate) {
            return;
        }
        navigateSchedule({
            cinema: activeCinema?.id,
            movie: activeMovie?.id,
            date,
        });
    };

    const handleSelectShowtime = (showtimeId: number) => {
        if (showtimeId === activeShowtime?.id) {
            return;
        }
        navigateSchedule({
            cinema: activeCinema?.id,
            movie: activeMovie?.id,
            date: activeDate || undefined,
            showtime: showtimeId,
        });
    };

    const activeDateIndex = dateChips.findIndex((chip) => chip.is_active);
    const prevAvailableChip = useMemo(() => {
        if (activeDateIndex <= 0) {
            return null;
        }
        for (let i = activeDateIndex - 1; i >= 0; i--) {
            if (dateChips[i]?.has_showtimes) {
                return dateChips[i];
            }
        }
        return null;
    }, [dateChips, activeDateIndex]);

    const nextAvailableChip = useMemo(() => {
        if (activeDateIndex === -1) {
            return null;
        }
        for (let i = activeDateIndex + 1; i < dateChips.length; i++) {
            if (dateChips[i]?.has_showtimes) {
                return dateChips[i];
            }
        }
        return null;
    }, [dateChips, activeDateIndex]);

    const handleToggleSeat = (seat: SeatItem) => {
        if (isAdminPreview || seat.state !== 'available' || !activeShowtime) {
            return;
        }

        setNotice(null);

        setSelectedSeatCodes((prev) => {
            if (prev.includes(seat.id)) {
                return prev.filter((id) => id !== seat.id);
            }

            if (prev.length >= maxSeatsPerBooking) {
                setNotice(
                    `Maksimal ${maxSeatsPerBooking} kursi dapat dipilih dalam satu transaksi.`,
                );
                return prev;
            }

            return [...prev, seat.id];
        });
    };

    const handleCheckout = () => {
        if (isAdminPreview || !activeShowtime || selectedSeats.length === 0) {
            return;
        }

        if (!authUser) {
            writeSavedSeatsForShowtime(
                activeShowtime.id,
                selectedSeats.map((seat) => seat.id),
            );

            const intendedQuery: Record<string, string | number> = {};
            if (activeCinema) {
                intendedQuery.cinema = activeCinema.id;
            }
            if (activeMovie) {
                intendedQuery.movie = activeMovie.id;
            }
            if (activeDate) {
                intendedQuery.date = activeDate;
            }
            intendedQuery.showtime = activeShowtime.id;

            const intendedUrl = home.url({ query: intendedQuery });

            router.visit(
                login.url({
                    query: { intended: intendedUrl },
                }),
            );
            return;
        }

        setNotice(null);

        checkoutForm.transform(() => ({
            showtime_id: activeShowtime.id,
            seat_ids: selectedSeats.map((seat) => seat.seat_id),
        }));

        checkoutForm.post(storeBooking.url(), {
            preserveScroll: true,
            onSuccess: () => {
                clearSavedSeatsForShowtime(activeShowtime.id);
            },
            onError: (errors) => {
                const message =
                    errors.seat_ids ??
                    errors.showtime_id ??
                    'Kursi yang dipilih sudah tidak tersedia. Silakan pilih kursi lain.';

                setNotice(message);

                router.reload({
                    only: ['seatMap'],
                });
            },
        });
    };

    const displayAlert = notice ?? flashError;

    const totalSelectedPrice = useMemo(
        () => selectedSeats.reduce((sum, seat) => sum + seat.price, 0),
        [selectedSeats],
    );

    const showMobileCheckoutBar =
        !isAdminPreview && Boolean(activeShowtime) && selectedSeats.length > 0;

    const mobileSeatSummary = useMemo(() => {
        if (selectedSeats.length === 0) {
            return '';
        }
        if (selectedSeats.length <= 2) {
            return selectedSeats.map((seat) => seat.id).join(', ');
        }
        return `${selectedSeats[0]?.id} +${selectedSeats.length - 1}`;
    }, [selectedSeats]);

    const emptySeatMapMessage = !activeCinema
        ? 'Belum ada lokasi bioskop aktif yang tersedia.'
        : !activeMovie
          ? 'Belum ada film yang sedang tayang saat ini.'
          : showtimesForDate.length === 0
            ? 'Belum ada jadwal tayang untuk tanggal ini. Pilih tanggal lain yang bertitik aktif.'
            : 'Peta kursi untuk jadwal ini belum tersedia.';

    return (
        <>
            <Head
                title={
                    activeMovie
                        ? `${activeMovie.title} — Pesan Tiket`
                        : 'Pesan Tiket Bioskop'
                }
            />

            <AppShell
                activeNav="home"
                size="wide"
                viewportFit
                detailPanelClassName={
                    showMobileCheckoutBar ? 'pb-24 lg:pb-0' : undefined
                }
                detailPanel={
                    <MovieDetailPanel
                        movie={activeMovie}
                        activeShowtime={activeShowtime}
                        selectedSeats={isAdminPreview ? [] : selectedSeats}
                        currency={currency}
                        onPlayTrailer={() => setTrailerOpen(true)}
                        onCheckout={handleCheckout}
                        readOnly={isAdminPreview}
                        isProcessing={checkoutForm.processing}
                    />
                }
            >
                <Header
                    time={activeShowtime?.starts_at_time ?? '--:--'}
                    venue={activeCinema?.name ?? 'Belum ada lokasi'}
                    subtitle={
                        isAdminPreview
                            ? 'Pratinjau situs pembeli (mode baca saja)'
                            : undefined
                    }
                    todayLabel={todayLabel}
                />

                <AdminPreviewBanner
                    compact
                    className="mx-4 mb-2.5 sm:mx-7 lg:mx-8"
                />

                {/* Compact Location & Movie Switchers */}
                {(cinemas.length > 1 || movies.length > 1) && (
                    <div className="flex flex-wrap items-center gap-2 bg-[var(--bg-surface)] px-4 pb-3 sm:px-7 lg:px-8">
                        {cinemas.length > 1 && activeCinema && (
                            <label className="inline-flex items-center gap-1.5 rounded-[10px] border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-1.5 text-xs text-[var(--text-secondary)]">
                                <span className="font-medium text-[var(--text-muted)]">
                                    Lokasi
                                </span>
                                <select
                                    aria-label="Pilih lokasi bioskop"
                                    value={activeCinema.id}
                                    onChange={(event) =>
                                        handleSelectCinema(
                                            Number(event.target.value),
                                        )
                                    }
                                    className="cursor-pointer bg-transparent font-semibold text-[var(--text-primary)] focus:outline-none"
                                >
                                    {cinemas.map((cinema) => (
                                        <option
                                            key={cinema.id}
                                            value={cinema.id}
                                            className="bg-[var(--bg-elevated)] text-[var(--text-primary)]"
                                        >
                                            {cinema.name}
                                        </option>
                                    ))}
                                </select>
                            </label>
                        )}

                        {movies.length > 1 && activeMovie && (
                            <div
                                role="tablist"
                                aria-label="Pilih film tayang"
                                className="scrollbar-subtle flex flex-1 items-center gap-1.5 overflow-x-auto py-0.5"
                            >
                                {movies.map((movie) => {
                                    const selected =
                                        movie.id === activeMovie.id;

                                    return (
                                        <button
                                            key={movie.id}
                                            type="button"
                                            role="tab"
                                            aria-selected={selected}
                                            onClick={() =>
                                                handleSelectMovie(movie.id)
                                            }
                                            className={cn(
                                                'shrink-0 cursor-pointer rounded-[10px] px-3 py-1.5 text-xs focus-ring transition-all duration-150 ease-out',
                                                selected
                                                    ? 'bg-[var(--text-primary)] font-semibold text-[var(--bg-surface)] shadow-[var(--shadow-card)]'
                                                    : 'border border-[var(--border-subtle)] bg-[var(--bg-subtle)] font-medium text-[var(--text-secondary)] hover:border-[var(--border-control)] hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)]',
                                            )}
                                        >
                                            {movie.title}
                                        </button>
                                    );
                                })}
                            </div>
                        )}
                    </div>
                )}

                <DatePicker
                    chips={dateChips}
                    onSelectDate={handleSelectDate}
                    onPrev={() => {
                        if (prevAvailableChip) {
                            handleSelectDate(prevAvailableChip.date);
                        }
                    }}
                    onNext={() => {
                        if (nextAvailableChip) {
                            handleSelectDate(nextAvailableChip.date);
                        }
                    }}
                    canPrev={prevAvailableChip !== null}
                    canNext={nextAvailableChip !== null}
                />

                {/* Compact Showtimes Strip for Selected Date */}
                {showtimesForDate.length > 0 && (
                    <div
                        role="group"
                        aria-label="Pilih jam tayang"
                        className="flex flex-wrap items-center gap-2 bg-[var(--bg-surface)] px-4 pb-3 sm:px-7 lg:px-8"
                    >
                        {showtimesForDate.map((showtime) => (
                            <button
                                key={showtime.id}
                                type="button"
                                aria-pressed={showtime.is_active}
                                onClick={() =>
                                    handleSelectShowtime(showtime.id)
                                }
                                className={cn(
                                    'inline-flex cursor-pointer items-center gap-2 rounded-[10px] px-3 py-1.5 text-xs focus-ring transition-all duration-150 ease-out',
                                    showtime.is_active
                                        ? 'border-[1.5px] border-[var(--accent-secondary-ink)] bg-[var(--accent-secondary-soft)] font-semibold text-[var(--text-primary)]'
                                        : 'border border-[var(--border-subtle)] bg-[var(--bg-elevated)] font-medium text-[var(--text-secondary)] hover:border-[var(--border-control)] hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)]',
                                )}
                            >
                                <span className="font-mono tabular-nums">
                                    {showtime.starts_at_time}
                                </span>
                                <span
                                    className={cn(
                                        'rounded-[6px] px-1.5 py-0.5 text-[10px] font-medium',
                                        showtime.is_active
                                            ? 'bg-[var(--bg-surface)] text-[var(--accent-secondary-ink)]'
                                            : 'bg-[var(--bg-subtle)] text-[var(--text-muted)]',
                                    )}
                                >
                                    {showtime.studio_name}
                                </span>
                            </button>
                        ))}
                    </div>
                )}

                {/* Alert / Flash Notice */}
                {(displayAlert || flashSuccess) && (
                    <div className="bg-[var(--bg-surface)] px-4 pb-2.5 sm:px-7 lg:px-8">
                        {displayAlert ? (
                            <div
                                role="alert"
                                className="flex items-center justify-between gap-3 rounded-[12px] border border-[var(--status-danger-border)] bg-[var(--status-danger-bg)] px-3.5 py-2.5 text-xs text-[var(--status-danger-text)]"
                            >
                                <span className="font-medium">
                                    {displayAlert}
                                </span>
                                <button
                                    type="button"
                                    onClick={() => setNotice(null)}
                                    aria-label="Tutup pemberitahuan"
                                    className="shrink-0 cursor-pointer rounded-[6px] px-2 py-0.5 text-[11px] font-semibold text-[var(--status-danger-text)] focus-ring transition-colors hover:bg-[var(--bg-surface)]/40"
                                >
                                    Tutup
                                </button>
                            </div>
                        ) : (
                            <div
                                role="status"
                                className="rounded-[12px] border border-[var(--status-success-border)] bg-[var(--status-success-bg)] px-3.5 py-2.5 text-xs font-medium text-[var(--status-success-text)]"
                            >
                                {flashSuccess}
                            </div>
                        )}
                    </div>
                )}

                <SeatMap
                    rows={seatMap}
                    selectedSeatIds={isAdminPreview ? [] : selectedSeatCodes}
                    onToggleSeat={handleToggleSeat}
                    maxSeatsPerBooking={maxSeatsPerBooking}
                    readOnly={!activeShowtime || isAdminPreview}
                    isTransitioning={isTransitioning}
                    emptyMessage={emptySeatMapMessage}
                />
            </AppShell>

            {showMobileCheckoutBar && (
                <div className="fixed inset-x-0 bottom-0 z-30 border-t border-[var(--border-subtle)] bg-[var(--bg-elevated)]/95 px-4 py-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] shadow-[var(--shadow-elevated)] backdrop-blur-md lg:hidden">
                    <div className="mx-auto flex max-w-xl items-center justify-between gap-3">
                        <div className="min-w-0">
                            <p className="truncate font-mono text-xs font-medium text-[var(--text-secondary)] tabular-nums">
                                {selectedSeats.length} kursi ·{' '}
                                {mobileSeatSummary}
                            </p>
                            <p className="font-mono text-sm font-bold text-[var(--text-primary)] tabular-nums">
                                {formatCurrency(totalSelectedPrice, currency)}
                            </p>
                        </div>

                        <button
                            type="button"
                            disabled={checkoutForm.processing}
                            onClick={handleCheckout}
                            className="inline-flex min-h-[42px] shrink-0 cursor-pointer items-center justify-center rounded-[12px] bg-[var(--accent-primary)] px-5 text-xs font-semibold text-[var(--text-on-accent)] shadow-[var(--shadow-primary-glow)] focus-ring transition-all duration-150 ease-out hover:bg-[var(--accent-primary-hover)] disabled:cursor-not-allowed disabled:opacity-50"
                        >
                            {checkoutForm.processing
                                ? 'Memproses...'
                                : 'Checkout'}
                        </button>
                    </div>
                </div>
            )}

            <TrailerModal
                open={trailerOpen}
                onClose={() => setTrailerOpen(false)}
                title={activeMovie?.title ?? 'Trailer Film'}
                youtubeId={activeMovie?.trailer_youtube_id ?? null}
            />
        </>
    );
}
