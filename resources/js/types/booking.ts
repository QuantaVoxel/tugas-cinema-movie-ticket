import type { SeatLockStatus, SeatType } from './cinema';

export type BookingStatus =
    | 'pending_payment'
    | 'waiting_verification'
    | 'confirmed'
    | 'rejected'
    | 'expired'
    | 'cancelled';

export type PaymentMethodType = 'bank_transfer' | 'ewallet' | 'qris';
export type PaymentVerificationStatus = 'pending' | 'approved' | 'rejected';

export interface PaymentMethod {
    id: number;
    name: string;
    type: PaymentMethodType;
    account_number: string | null;
    account_holder: string | null;
    qr_code_path: string | null;
    qr_code_url: string | null;
    instructions: string | null;
    is_active: boolean;
    sort_order: number;
}

export interface PaymentMethodSnapshot {
    name: string;
    type: PaymentMethodType;
    account_number: string | null;
    account_holder: string | null;
}

export interface PaymentProof {
    id: number;
    booking_id: number;
    payment_method_id: number;
    payment_method_snapshot: PaymentMethodSnapshot;
    amount: number;
    proof_path?: string;
    proof_url?: string;
    proof_mime: string;
    proof_size: number;
    sender_name: string | null;
    customer_note: string | null;
    status: PaymentVerificationStatus;
    admin_note: string | null;
    uploaded_at: string;
    reviewed_by?: number | null;
    reviewed_at: string | null;
    payment_method?: PaymentMethod;
}

export interface BookingSeatItem {
    id: number;
    booking_id?: number;
    seat_id: number;
    seat_code: string;
    seat_type: SeatType;
    unit_price: number;
    lock_status: SeatLockStatus;
}

export interface BookingShowtimeSummary {
    id: number;
    show_date: string;
    starts_at: string;
    starts_at_time: string;
    movie: {
        id: number;
        title: string;
        poster_url: string | null;
        duration_minutes: number | null;
    };
    studio: {
        id: number;
        name: string;
        cinema: {
            id: number;
            name: string;
            city: string;
        };
    };
}

export interface Booking {
    id: number;
    booking_code: string;
    eticket_code: string | null;
    user_id: number;
    showtime_id: number;
    seat_count: number;
    total_amount: number;
    currency: 'IDR' | 'USD';
    status: BookingStatus;
    expires_at: string | null;
    submitted_at: string | null;
    verified_by?: number | null;
    verified_at: string | null;
    rejection_reason: string | null;
    cancelled_at: string | null;
    created_at: string;
    seats?: BookingSeatItem[];
    latest_payment?: PaymentProof | null;
    showtime?: BookingShowtimeSummary;
    user?: {
        id: number;
        name: string;
        email: string;
    };
}

export interface ETicket {
    booking_code: string;
    eticket_code: string;
    movie_title: string;
    cinema_name: string;
    studio_name: string;
    starts_at: string;
    seats: string[];
    total_amount: number;
    currency: 'IDR' | 'USD';
    holder_name: string;
    confirmed_at: string;
}
