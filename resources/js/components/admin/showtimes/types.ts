import type { PaginatedData, ShowtimeStatus } from '@/types';

export interface ShowtimeCinemaRef {
    id: number;
    name: string;
    city: string;
    timezone: string;
}

export interface ShowtimeStudioRef {
    id: number;
    cinema_id: number;
    name: string;
    total_seats: number;
    cinema: ShowtimeCinemaRef;
}

export interface ShowtimeMovieRef {
    id: number;
    title: string;
    duration_minutes: number | null;
    status: string;
    poster_url: string | null;
}

export interface AdminShowtimeItem {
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

export interface CinemaOption {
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

export interface MovieOption {
    id: number;
    title: string;
    status: string;
    duration_minutes: number | null;
    poster_url: string | null;
    has_synopsis: boolean;
    has_poster: boolean;
    is_schedulable: boolean;
}

export interface ShowtimeFilters {
    cinema_id: string;
    movie_id: string;
    show_date: string;
    status: string;
}

export interface ShowtimeCalendarRange {
    start: string;
    end: string;
}

export interface ShowtimesPageProps {
    showtimes: PaginatedData<AdminShowtimeItem>;
    calendarShowtimes: AdminShowtimeItem[];
    calendarMonth: string;
    calendarRange: ShowtimeCalendarRange;
    cinemas: CinemaOption[];
    movies: MovieOption[];
    filters: ShowtimeFilters;
    cleaningBufferMinutes: number;
    pendingVerificationsCount?: number;
}

export type ShowtimeViewMode = 'calendar' | 'table';
export type CalendarGranularity = 'week' | 'month';
export type ShowtimeDrawerMode = 'single' | 'batch';
export type BatchTimeMode = 'auto_range' | 'manual_times';
export type BatchSlotCheckStatus = 'valid' | 'conflict' | 'past';

export interface BatchPreviewSlot {
    show_date: string;
    start_time: string;
    end_time: string;
    movie_end_time: string;
    status_check: BatchSlotCheckStatus;
    reason: string | null;
    conflicting_movie_title: string | null;
    conflicting_time_range: string | null;
}

export interface BatchPreviewSummary {
    total: number;
    valid_count: number;
    conflict_count: number;
    past_count: number;
}

export interface BatchPreviewResponse {
    summary: BatchPreviewSummary;
    cinema_timezone: string;
    cleaning_buffer_minutes: number;
    duration_minutes: number;
    slots: BatchPreviewSlot[];
}

export interface ShowtimePrefill {
    mode?: ShowtimeDrawerMode;
    showDate?: string;
    startTime?: string;
    cinemaId?: number;
    movieId?: number;
}

export function estimateLocalEndTime(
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
