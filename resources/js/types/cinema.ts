import type { CinemaSummary } from './auth';

export type SeatState = 'available' | 'reserved' | 'buyout' | 'selected';
export type SeatLockStatus = 'reserved' | 'buyout' | 'released';
export type SeatSide = 'left' | 'right';
export type SeatType = 'regular' | 'vip';
export type ShowtimeStatus = 'active' | 'cancelled';

export interface Cinema extends CinemaSummary {
    slug: string;
    address: string | null;
    timezone: string;
    is_active: boolean;
    studios_count?: number;
    created_at?: string;
    updated_at?: string;
}

export interface Studio {
    id: number;
    cinema_id: number;
    name: string;
    regular_rows: number;
    r1_seats_per_side: number;
    regular_seats_per_side: number;
    vip_seats_per_side: number;
    total_seats: number;
    is_active: boolean;
    cinema?: CinemaSummary;
}

export interface SeatItem {
    seat_id: number;
    id: string;
    row: string;
    number: number;
    state: Exclude<SeatState, 'selected'>;
    vip: boolean;
    price: number;
}

export interface SeatRow {
    label: string;
    row_code: string;
    is_vip: boolean;
    is_inset: boolean;
    has_walkway_after: boolean;
    left: SeatItem[];
    right: SeatItem[];
}

export interface DateChip {
    date: string;
    day_number: string;
    weekday_short: string;
    has_showtimes: boolean;
    is_active: boolean;
}

export interface ShowtimeSummary {
    id: number;
    starts_at_time: string;
    studio_name: string;
    regular_price: number;
    vip_price: number;
    is_active: boolean;
}

export interface ActiveShowtime {
    id: number;
    starts_at_time: string;
    short_date: string;
    cinema_name: string;
    studio_name: string;
    max_seats_per_booking: number;
}

export interface Showtime {
    id: number;
    movie_id: number;
    studio_id: number;
    show_date: string;
    starts_at: string;
    ends_at: string;
    starts_at_time?: string;
    regular_price: number;
    vip_price: number;
    status: ShowtimeStatus;
}

export interface BookingHomeMovieSummary {
    id: number;
    title: string;
    slug: string;
    poster_url: string;
}

export interface BookingHomeCast {
    id: number;
    actor_name: string;
    role_name: string | null;
    avatar_url: string | null;
}

export interface BookingHomeActiveMovie {
    id: number;
    title: string;
    duration_minutes: number;
    genres: string[];
    synopsis: string;
    poster_url: string;
    trailer_youtube_id: string | null;
    casts: BookingHomeCast[];
}

export interface BookingHomeProps {
    cinemas: CinemaSummary[];
    activeCinema: CinemaSummary | null;
    movies: BookingHomeMovieSummary[];
    activeMovie: BookingHomeActiveMovie | null;
    dateChips: DateChip[];
    todayLabel: string;
    showtimesForDate: ShowtimeSummary[];
    activeShowtime: ActiveShowtime | null;
    seatMap: SeatRow[];
}
