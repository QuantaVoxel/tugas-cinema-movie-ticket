import { Link } from '@inertiajs/react';
import { Badge, Button } from '@/components/ui';
import { formatCurrency } from '@/lib/format';
import { cn } from '@/lib/utils';
import { home } from '@/routes';
import type { Booking, CurrencyConfig } from '@/types';
import { HOLD_DURATION_SECONDS, formatCountdown } from './paymentUtils';

export interface BookingSummaryColumnProps {
    booking: Booking;
    currency?: CurrencyConfig;
    isPendingPayment: boolean;
    isHoldExpired: boolean;
    remainingSeconds: number;
    copiedKey: string | null;
    onCopy: (key: string, value: string) => void;
    onOpenCancelModal: () => void;
}

function TimerIcon({ className }: { className?: string }) {
    return (
        <svg
            width="15"
            height="15"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
            className={className}
        >
            <circle cx="12" cy="13" r="8" />
            <path d="M12 9v4l2.5 1.5" />
            <path d="M9 2h6" />
        </svg>
    );
}

function CopyCheckIcon({ copied }: { copied: boolean }) {
    if (copied) {
        return (
            <svg
                width="13"
                height="13"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.3"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
            >
                <polyline points="20 6 9 17 4 12" />
            </svg>
        );
    }

    return (
        <svg
            width="13"
            height="13"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
        >
            <rect width="14" height="14" x="8" y="8" rx="2" />
            <path d="M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2" />
        </svg>
    );
}

export function BookingSummaryColumn({
    booking,
    currency,
    isPendingPayment,
    isHoldExpired,
    remainingSeconds,
    copiedKey,
    onCopy,
    onOpenCancelModal,
}: BookingSummaryColumnProps) {
    const showtime = booking.showtime;
    const seats = booking.seats ?? [];
    const isUrgent =
        isPendingPayment && !isHoldExpired && remainingSeconds <= 180;
    const progressPercent = Math.min(
        100,
        Math.max(0, (remainingSeconds / HOLD_DURATION_SECONDS) * 100),
    );
    const isAmountCopied = copiedKey === 'total-amount';

    return (
        <aside className="flex flex-col gap-4 rounded-[20px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 shadow-[var(--shadow-card)] sm:p-5">
            {/* Hold 15-Minute Countdown Banner or Non-Pending Status Summary */}
            {isPendingPayment ? (
                <div
                    aria-live="polite"
                    data-testid="hold-countdown-banner"
                    className={cn(
                        'rounded-[16px] border p-3.5 transition-colors sm:p-4',
                        isHoldExpired
                            ? 'border-[var(--status-danger-border)] bg-[var(--status-danger-bg)]'
                            : isUrgent
                              ? 'border-[var(--status-warning-border)] bg-[var(--status-warning-bg)]'
                              : 'border-[var(--status-info-border)] bg-[var(--status-info-bg)]',
                    )}
                >
                    <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                            <div
                                className={cn(
                                    'flex items-center gap-1.5 text-xs font-bold',
                                    isHoldExpired
                                        ? 'text-[var(--status-danger-text)]'
                                        : isUrgent
                                          ? 'text-[var(--status-warning-text)]'
                                          : 'text-[var(--status-info-text)]',
                                )}
                            >
                                <TimerIcon className="shrink-0" />
                                <span>
                                    {isHoldExpired
                                        ? 'Waktu Hold 15 Menit Habis'
                                        : isUrgent
                                          ? 'Segera Selesaikan Pembayaran'
                                          : 'Sisa Waktu Hold Kursi'}
                                </span>
                            </div>
                            <p className="mt-1 text-[11px] leading-4 text-[var(--text-secondary)]">
                                {isHoldExpired
                                    ? 'Kursi akan dilepas otomatis oleh sistem.'
                                    : 'Kursi terkunci selama 15 menit hingga bukti terkirim.'}
                            </p>
                        </div>

                        <div
                            className={cn(
                                'shrink-0 rounded-[12px] border px-3 py-1.5 font-mono text-xl leading-none font-bold tabular-nums shadow-[var(--shadow-card)]',
                                isHoldExpired
                                    ? 'border-[var(--status-danger-border)] bg-[var(--bg-surface)] text-[var(--status-danger-text)]'
                                    : isUrgent
                                      ? 'border-[var(--status-warning-border)] bg-[var(--bg-surface)] text-[var(--status-warning-text)]'
                                      : 'border-[var(--status-info-border)] bg-[var(--bg-surface)] text-[var(--status-info-text)]',
                            )}
                        >
                            {formatCountdown(remainingSeconds)}
                        </div>
                    </div>

                    <div className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-[var(--bg-surface)]/80">
                        <div
                            className={cn(
                                'h-full rounded-full transition-all duration-500 ease-out',
                                isHoldExpired
                                    ? 'bg-[var(--status-danger-text)]'
                                    : isUrgent
                                      ? 'bg-[var(--status-warning-text)]'
                                      : 'bg-[var(--status-info-text)]',
                            )}
                            style={{ width: `${progressPercent}%` }}
                        />
                    </div>
                </div>
            ) : booking.status === 'waiting_verification' ? (
                <div className="flex items-center justify-between gap-3 rounded-[16px] border border-[var(--status-info-border)] bg-[var(--status-info-bg)] px-4 py-3.5">
                    <div className="min-w-0">
                        <p className="text-xs font-bold text-[var(--status-info-text)]">
                            Hold Timer Dihentikan
                        </p>
                        <p className="mt-0.5 text-[11px] leading-4 text-[var(--text-secondary)]">
                            Kursi Anda terkunci aman menunggu verifikasi Admin.
                        </p>
                    </div>
                    <Badge variant="info" className="shrink-0">
                        Antrean FIFO
                    </Badge>
                </div>
            ) : booking.status === 'confirmed' ? (
                <div className="flex items-center justify-between gap-3 rounded-[16px] border border-[var(--status-success-border)] bg-[var(--status-success-bg)] px-4 py-3.5">
                    <div className="min-w-0">
                        <p className="text-xs font-bold text-[var(--status-success-text)]">
                            Pembayaran Terkonfirmasi
                        </p>
                        <p className="mt-0.5 text-[11px] leading-4 text-[var(--text-secondary)]">
                            E-Ticket siap digunakan di pintu studio.
                        </p>
                    </div>
                    <Badge variant="success" className="shrink-0">
                        LUNAS
                    </Badge>
                </div>
            ) : booking.status === 'rejected' ? (
                <div className="flex items-center justify-between gap-3 rounded-[16px] border border-[var(--status-danger-border)] bg-[var(--status-danger-bg)] px-4 py-3.5">
                    <div className="min-w-0">
                        <p className="text-xs font-bold text-[var(--status-danger-text)]">
                            Pembayaran Ditolak
                        </p>
                        <p className="mt-0.5 text-[11px] leading-4 text-[var(--text-secondary)]">
                            Kursi telah dilepas kembali ke peta kursi.
                        </p>
                    </div>
                    <Badge variant="danger" className="shrink-0">
                        Ditolak
                    </Badge>
                </div>
            ) : (
                <div className="flex items-center justify-between gap-3 rounded-[16px] border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-4 py-3.5">
                    <div className="min-w-0">
                        <p className="text-xs font-bold text-[var(--text-primary)]">
                            {booking.status === 'expired'
                                ? 'Pesanan Kedaluwarsa'
                                : 'Pesanan Dibatalkan'}
                        </p>
                        <p className="mt-0.5 text-[11px] leading-4 text-[var(--text-muted)]">
                            Kursi telah dilepas kembali ke peta kursi.
                        </p>
                    </div>
                    <Badge variant="muted" className="shrink-0">
                        {booking.status === 'expired'
                            ? 'Kedaluwarsa'
                            : 'Dibatalkan'}
                    </Badge>
                </div>
            )}

            {/* Movie Poster + Venue + Schedule */}
            {showtime && (
                <div className="flex items-start gap-3.5 rounded-[16px] border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-3.5">
                    {showtime.movie.poster_url ? (
                        <img
                            src={showtime.movie.poster_url}
                            alt={showtime.movie.title}
                            className="h-20 w-14 shrink-0 rounded-[10px] border border-[var(--border-subtle)] object-cover shadow-[var(--shadow-card)]"
                        />
                    ) : (
                        <div className="flex h-20 w-14 shrink-0 items-center justify-center rounded-[10px] border border-[var(--border-subtle)] bg-[var(--bg-subtle)] font-display text-xs font-bold text-[var(--text-secondary)]">
                            {showtime.movie.title.slice(0, 2).toUpperCase()}
                        </div>
                    )}

                    <div className="min-w-0 flex-1 space-y-1">
                        <h2 className="line-clamp-2 font-display text-sm leading-5 font-bold text-[var(--text-primary)]">
                            {showtime.movie.title}
                        </h2>
                        <p className="truncate text-xs text-[var(--text-secondary)]">
                            {showtime.studio.cinema.name} ·{' '}
                            {showtime.studio.name}
                        </p>
                        <div className="flex flex-wrap items-center gap-1.5 pt-1">
                            <span className="inline-flex items-center rounded-[8px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2 py-0.5 font-mono text-[11px] font-semibold text-[var(--text-primary)] tabular-nums">
                                {showtime.show_date} · {showtime.starts_at_time}
                            </span>
                            {showtime.movie.duration_minutes && (
                                <span className="text-[11px] text-[var(--text-muted)]">
                                    {showtime.movie.duration_minutes} mnt
                                </span>
                            )}
                        </div>
                    </div>
                </div>
            )}

            {/* Locked Seat Badges */}
            <div className="space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                    <p className="text-xs font-semibold text-[var(--text-primary)]">
                        Kursi Terkunci ({seats.length})
                    </p>
                    <span className="font-mono text-[11px] font-medium text-[var(--text-muted)] tabular-nums">
                        {booking.booking_code}
                    </span>
                </div>

                <div className="flex flex-wrap gap-1.5">
                    {seats.map((seat) => (
                        <div
                            key={seat.id}
                            className="inline-flex items-center gap-1.5 rounded-[10px] border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2.5 py-1.5 text-xs"
                        >
                            <span
                                className={cn(
                                    'h-2 w-2 shrink-0 rounded-full',
                                    seat.seat_type === 'vip'
                                        ? 'bg-[var(--accent-secondary-ink)]'
                                        : 'bg-[var(--accent-primary-ink)]',
                                )}
                                aria-hidden="true"
                            />
                            <span className="font-mono font-bold text-[var(--text-primary)]">
                                {seat.seat_code}
                            </span>
                            <span className="rounded-[5px] bg-[var(--bg-subtle)] px-1.5 py-0.5 text-[10px] font-semibold text-[var(--text-muted)]">
                                {seat.seat_type === 'vip' ? 'VIP' : 'REG'}
                            </span>
                            <span className="font-mono text-[11px] font-medium text-[var(--text-secondary)] tabular-nums">
                                {formatCurrency(seat.unit_price, currency)}
                            </span>
                        </div>
                    ))}
                </div>
            </div>

            {/* Total Breakdown & Copy Nominal */}
            <div className="mt-auto space-y-3 border-t border-[var(--border-subtle)] pt-3.5">
                <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                        <p className="text-[11px] font-medium text-[var(--text-muted)]">
                            Total Tagihan ({seats.length} kursi)
                        </p>
                        <p className="font-display text-xl leading-tight font-bold text-[var(--text-primary)] tabular-nums">
                            {formatCurrency(booking.total_amount, currency)}
                        </p>
                    </div>

                    <Button
                        type="button"
                        variant={isAmountCopied ? 'outline' : 'secondary'}
                        size="sm"
                        leftIcon={<CopyCheckIcon copied={isAmountCopied} />}
                        onClick={() =>
                            onCopy('total-amount', String(booking.total_amount))
                        }
                        className={cn(
                            isAmountCopied &&
                                'border-[var(--status-success-border)] bg-[var(--status-success-bg)] text-[var(--status-success-text)]',
                        )}
                    >
                        {isAmountCopied ? 'Nominal Tersalin' : 'Salin Nominal'}
                    </Button>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--border-subtle)] pt-3">
                    <Link
                        href={home.url()}
                        className="inline-flex min-h-9 items-center rounded-[8px] px-1 text-xs font-medium text-[var(--text-secondary)] focus-ring transition-colors hover:text-[var(--text-primary)]"
                    >
                        &larr; Kembali ke Beranda
                    </Link>

                    {isPendingPayment && (
                        <button
                            type="button"
                            onClick={onOpenCancelModal}
                            className="inline-flex min-h-9 cursor-pointer items-center rounded-[10px] px-2.5 text-xs font-semibold text-[var(--status-danger-text)] focus-ring transition-colors hover:bg-[var(--status-danger-bg)]"
                        >
                            Batalkan Pesanan
                        </button>
                    )}
                </div>
            </div>
        </aside>
    );
}
