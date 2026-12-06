import type { BadgeVariant } from '@/components/ui';
import type { BookingStatus, PaymentMethodType } from '@/types';

export const BOOKING_STATUS_BADGE_MAP: Record<
    BookingStatus,
    { label: string; variant: BadgeVariant }
> = {
    pending_payment: { label: 'Menunggu Pembayaran', variant: 'warning' },
    waiting_verification: {
        label: 'Menunggu Verifikasi Admin',
        variant: 'blue',
    },
    confirmed: { label: 'LUNAS / BUYOUT', variant: 'success' },
    rejected: { label: 'Ditolak Admin', variant: 'red' },
    expired: { label: 'Kedaluwarsa', variant: 'muted' },
    cancelled: { label: 'Dibatalkan', variant: 'muted' },
};

export const PAYMENT_METHOD_TYPE_LABEL: Record<PaymentMethodType, string> = {
    bank_transfer: 'Transfer Bank',
    ewallet: 'E-Wallet',
    qris: 'QRIS',
};

export const HOLD_DURATION_SECONDS = 15 * 60;

export function computeRemainingSeconds(
    expiresAt: string | null,
    serverOffsetMs: number,
    nowMs: number = Date.now(),
): number {
    if (!expiresAt) {
        return 0;
    }

    const expiresMs = Date.parse(expiresAt);
    if (Number.isNaN(expiresMs)) {
        return 0;
    }

    const adjustedNowMs = nowMs + serverOffsetMs;

    return Math.max(0, Math.floor((expiresMs - adjustedNowMs) / 1000));
}

export function formatCountdown(totalSeconds: number): string {
    const safeSeconds = Math.max(0, totalSeconds);
    const minutes = Math.floor(safeSeconds / 60);
    const seconds = safeSeconds % 60;

    return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
}

export function formatDateTimeId(isoString: string | null): string {
    if (!isoString) {
        return '-';
    }

    const parsed = new Date(isoString);
    if (Number.isNaN(parsed.getTime())) {
        return isoString;
    }

    return new Intl.DateTimeFormat('id-ID', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
    }).format(parsed);
}
