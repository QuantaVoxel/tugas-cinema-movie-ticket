import type { BadgeVariant } from '@/components/ui';
import { formatCurrency } from '@/lib/format';
import type { Booking, BookingStatus, SeatLockStatus } from '@/types';

export type VerificationTabKey =
    | 'waiting_verification'
    | 'pending_payment'
    | 'confirmed'
    | 'rejected'
    | 'expired';

export interface VerificationBookingItem extends Booking {
    user: {
        id: number;
        name: string;
        email: string;
    };
    verifier?: {
        id: number;
        name: string;
    } | null;
}

export interface VerificationShowBooking extends Booking {
    user: {
        id: number;
        name: string;
        email: string;
        phone: string | null;
    };
    verifier?: {
        id: number;
        name: string;
        email: string;
    } | null;
    showtime?: NonNullable<Booking['showtime']> & {
        ends_at_time?: string;
        formatted_date?: string;
        movie: NonNullable<Booking['showtime']>['movie'] & {
            genres?: string[];
        };
    };
}

export const VERIFICATION_TABS: Array<{
    key: VerificationTabKey;
    label: string;
}> = [
    { key: 'waiting_verification', label: 'Menunggu Verifikasi (FIFO)' },
    { key: 'confirmed', label: 'Disetujui' },
    { key: 'rejected', label: 'Ditolak' },
    { key: 'pending_payment', label: 'Belum Upload' },
    { key: 'expired', label: 'Kedaluwarsa' },
];

export const STATUS_BADGE_MAP: Record<
    BookingStatus,
    { label: string; variant: BadgeVariant }
> = {
    pending_payment: { label: 'Menunggu Pembayaran', variant: 'warning' },
    waiting_verification: { label: 'Menunggu Verifikasi', variant: 'blue' },
    confirmed: { label: 'Confirmed · BUYOUT', variant: 'success' },
    rejected: { label: 'Ditolak', variant: 'red' },
    expired: { label: 'Kedaluwarsa', variant: 'muted' },
    cancelled: { label: 'Dibatalkan', variant: 'muted' },
};

export const SEAT_LOCK_BADGE_MAP: Record<
    SeatLockStatus,
    { label: string; variant: BadgeVariant }
> = {
    reserved: { label: 'RESERVED', variant: 'neutral' },
    buyout: { label: 'BUYOUT', variant: 'blue' },
    released: { label: 'RELEASED', variant: 'muted' },
};

export function formatDateTime(isoString: string | null): string {
    if (!isoString) {
        return '-';
    }

    const date = new Date(isoString);
    if (Number.isNaN(date.getTime())) {
        return isoString;
    }

    return new Intl.DateTimeFormat('id-ID', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
    }).format(date);
}

export function formatWaitDuration(isoString: string | null): string {
    if (!isoString) {
        return 'Baru masuk';
    }

    const timestamp = new Date(isoString).getTime();
    if (Number.isNaN(timestamp)) {
        return '-';
    }

    const diffMinutes = Math.max(
        0,
        Math.floor((Date.now() - timestamp) / 60000),
    );
    if (diffMinutes < 1) {
        return 'Baru saja';
    }
    if (diffMinutes < 60) {
        return `${diffMinutes} mnt lalu`;
    }

    const hours = Math.floor(diffMinutes / 60);
    const remainingMinutes = diffMinutes % 60;
    if (hours < 24) {
        return remainingMinutes > 0
            ? `${hours}j ${remainingMinutes}m`
            : `${hours} jam lalu`;
    }

    const days = Math.floor(hours / 24);
    const remainingHours = hours % 24;
    return remainingHours > 0 ? `${days}h ${remainingHours}j` : `${days} hari`;
}

export function formatBytes(bytes: number): string {
    if (bytes < 1024) {
        return `${bytes} B`;
    }
    if (bytes < 1024 * 1024) {
        return `${(bytes / 1024).toFixed(1)} KB`;
    }

    return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function formatBookingCurrency(
    amountMinorUnits: number,
    currencyCode?: 'IDR' | 'USD',
): string {
    if (currencyCode === 'USD') {
        return formatCurrency(amountMinorUnits, {
            code: 'USD',
            symbol: '$',
            minorUnit: 100,
        });
    }

    return formatCurrency(amountMinorUnits);
}
