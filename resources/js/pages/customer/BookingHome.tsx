import { Head, router, useForm, usePage } from '@inertiajs/react';
import { useEffect, useMemo, useState } from 'react';
import { store as storeBooking } from '@/actions/App/Http/Controllers/Customer/BookingController';
import {
    AppShell,
    DatePicker,
    Header,
    MovieDetailPanel,
    SeatMap,
    TrailerModal,
} from '@/components/cinema';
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
        if (!activeShowtime) {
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
    }, [activeShowtime?.id]);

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
        if (seat.state !== 'available' || !activeShowtime) {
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
        if (!activeShowtime || selectedSeats.length === 0) {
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
                detailPanel={
                    <MovieDetailPanel
                        movie={activeMovie}
                        activeShowtime={activeShowtime}
                        selectedSeats={selectedSeats}
                        currency={currency}
                        onPlayTrailer={() => setTrailerOpen(true)}
                        onCheckout={handleCheckout}
                        isProcessing={checkoutForm.processing}
                    />
                }
            >
                <Header
                    time={activeShowtime?.starts_at_time ?? '--:--'}
                    venue={activeCinema?.name ?? 'Belum ada lokasi'}
                    todayLabel={todayLabel}
                />

                {/* Compact Location & Movie Switchers */}
                {(cinemas.length > 1 || movies.length > 1) && (
                    <div className="flex flex-wrap items-center gap-2 bg-white px-6 pb-2.5 sm:px-9">
                        {cinemas.length > 1 && activeCinema && (
                            <label className="inline-flex items-center gap-1.5 rounded-[10px] bg-[#F3F4F6] px-2.5 py-1.5 text-[11px] text-[#6B7078]">
                                <span className="font-medium text-[#8A8F98]">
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
                                    className="cursor-pointer bg-transparent font-semibold text-[#23262D] focus:outline-none"
                                >
                                    {cinemas.map((cinema) => (
                                        <option
                                            key={cinema.id}
                                            value={cinema.id}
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
                                className="scrollbar-subtle flex flex-1 items-center gap-1.5 overflow-x-auto"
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
                                                'shrink-0 cursor-pointer rounded-[10px] px-3 py-1.5 text-[11px] transition-all duration-150 ease-out',
                                                selected
                                                    ? 'bg-[#23262D] font-semibold text-white'
                                                    : 'bg-[#F3F4F6] font-medium text-[#6B7078] hover:bg-[#E8E9EC] hover:text-[#23262D]',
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
                        className="flex flex-wrap items-center gap-2 bg-white px-6 pb-3 sm:px-9"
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
                                    'inline-flex cursor-pointer items-center gap-1.5 rounded-[10px] border px-3 py-1.5 text-[11px] transition-all duration-150 ease-out',
                                    showtime.is_active
                                        ? 'border-[#23262D] bg-[#23262D] font-bold text-white'
                                        : 'border-[#E6E8EB] bg-white font-medium text-[#6B7078] hover:border-[#D5D8DD] hover:bg-[#F8F8F9] hover:text-[#23262D]',
                                )}
                            >
                                <span>{showtime.starts_at_time}</span>
                                <span
                                    className={cn(
                                        'text-[10px] font-normal',
                                        showtime.is_active
                                            ? 'text-white/75'
                                            : 'text-[#8A8F98]',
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
                    <div className="bg-white px-6 pb-2.5 sm:px-9">
                        {displayAlert ? (
                            <div
                                role="alert"
                                className="flex items-center justify-between gap-3 rounded-[12px] border border-[#E6E8EB] bg-[#F8F8F9] px-3.5 py-2.5 text-xs text-[#23262D]"
                            >
                                <span className="font-medium">
                                    {displayAlert}
                                </span>
                                <button
                                    type="button"
                                    onClick={() => setNotice(null)}
                                    aria-label="Tutup pemberitahuan"
                                    className="shrink-0 cursor-pointer rounded-[6px] px-1.5 py-0.5 text-[11px] text-[#6B7078] hover:bg-[#E8E9EC] hover:text-[#23262D]"
                                >
                                    Tutup
                                </button>
                            </div>
                        ) : (
                            <div
                                role="status"
                                className="rounded-[12px] border border-[#DCEEF7] bg-[#F4FAFD] px-3.5 py-2.5 text-xs font-medium text-[#23262D]"
                            >
                                {flashSuccess}
                            </div>
                        )}
                    </div>
                )}

                <SeatMap
                    rows={seatMap}
                    selectedSeatIds={selectedSeatCodes}
                    onToggleSeat={handleToggleSeat}
                    maxSeatsPerBooking={maxSeatsPerBooking}
                    readOnly={!activeShowtime}
                    isTransitioning={isTransitioning}
                    emptyMessage={emptySeatMapMessage}
                />
            </AppShell>

            <TrailerModal
                open={trailerOpen}
                onClose={() => setTrailerOpen(false)}
                title={activeMovie?.title ?? 'Trailer Film'}
                youtubeId={activeMovie?.trailer_youtube_id ?? null}
            />
        </>
    );
}
