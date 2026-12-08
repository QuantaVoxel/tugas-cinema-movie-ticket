import { Link } from '@inertiajs/react';
import { show as bookingShow } from '@/actions/App/Http/Controllers/Customer/BookingController';
import { show as ticketShow } from '@/actions/App/Http/Controllers/Customer/TicketController';
import {
    BOOKING_STATUS_BADGE_MAP,
    formatCountdown,
    formatDateTimeId,
} from '@/components/customer/payment';
import { Badge, Button } from '@/components/ui';
import { formatCurrency } from '@/lib/format';
import { cn } from '@/lib/utils';
import type { Booking, CurrencyConfig } from '@/types';

export interface TicketBookingItem extends Booking {
    showtime?: NonNullable<Booking['showtime']> & {
        ends_at_time?: string;
        formatted_date?: string;
        movie: NonNullable<Booking['showtime']>['movie'] & {
            genres?: string[];
        };
    };
}

export interface TicketBoardingCardProps {
    ticket: TicketBookingItem;
    section: 'active' | 'pending' | 'history';
    currency?: CurrencyConfig;
    remainingSeconds?: number;
}

export function TicketBoardingCard({
    ticket,
    section,
    currency,
    remainingSeconds = 0,
}: TicketBoardingCardProps) {
    const showtime = ticket.showtime;
    const seatCodes = (ticket.seats ?? []).map((seat) => seat.seat_code);
    const badge = BOOKING_STATUS_BADGE_MAP[ticket.status];
    const isConfirmed = ticket.status === 'confirmed';
    const isPendingPayment = ticket.status === 'pending_payment';
    const isWaitingVerification = ticket.status === 'waiting_verification';
    const isRejected = ticket.status === 'rejected';

    const testId =
        section === 'active'
            ? `active-ticket-${ticket.booking_code}`
            : section === 'pending'
              ? `pending-ticket-${ticket.booking_code}`
              : `history-ticket-${ticket.booking_code}`;

    return (
        <article
            data-testid={testId}
            className={cn(
                'relative flex flex-col overflow-hidden rounded-[20px] border bg-[var(--bg-surface)] shadow-[var(--shadow-card)] transition-all duration-150 hover:border-[var(--border-control)] hover:shadow-[var(--shadow-elevated)] sm:flex-row',
                isConfirmed
                    ? 'border-[var(--status-info-border)]'
                    : 'border-[var(--border-subtle)]',
            )}
        >
            {/* Left / Top Status Accent Bar */}
            <div
                aria-hidden="true"
                className={cn(
                    'h-1.5 w-full shrink-0 sm:h-auto sm:w-1.5',
                    isConfirmed
                        ? 'bg-[var(--accent-secondary)]'
                        : isPendingPayment
                          ? 'bg-[var(--status-warning-text)]'
                          : isWaitingVerification
                            ? 'bg-[var(--accent-secondary-ink)]'
                            : isRejected
                              ? 'bg-[var(--accent-primary)]'
                              : 'bg-[var(--border-control)]',
                )}
            />

            {/* Main Boarding Pass Body */}
            <div className="flex min-w-0 flex-1 items-start gap-3.5 p-4 sm:p-5">
                {showtime?.movie.poster_url ? (
                    <img
                        src={showtime.movie.poster_url}
                        alt={showtime.movie.title}
                        className="h-20 w-14 shrink-0 rounded-[10px] border border-[var(--border-subtle)] object-cover shadow-[var(--shadow-card)]"
                    />
                ) : (
                    <div className="flex h-20 w-14 shrink-0 items-center justify-center rounded-[10px] border border-[var(--border-subtle)] bg-[var(--bg-elevated)] font-display text-xs font-bold text-[var(--text-secondary)]">
                        {(showtime?.movie.title ?? 'CT')
                            .slice(0, 2)
                            .toUpperCase()}
                    </div>
                )}

                <div className="min-w-0 flex-1 space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2">
                        <Badge variant={isConfirmed ? 'info' : badge.variant}>
                            {badge.label}
                        </Badge>
                        {isConfirmed && ticket.eticket_code ? (
                            <span className="font-mono text-xs font-bold text-[var(--accent-secondary-ink)] tabular-nums">
                                {ticket.eticket_code}
                            </span>
                        ) : (
                            <span className="font-mono text-xs font-semibold text-[var(--text-secondary)] tabular-nums">
                                {ticket.booking_code}
                            </span>
                        )}
                        {isPendingPayment && (
                            <span
                                className={cn(
                                    'rounded-[8px] border px-2 py-0.5 font-mono text-[11px] font-bold tabular-nums',
                                    remainingSeconds > 0
                                        ? 'border-[var(--status-warning-border)] bg-[var(--status-warning-bg)] text-[var(--status-warning-text)]'
                                        : 'border-[var(--status-danger-border)] bg-[var(--status-danger-bg)] text-[var(--status-danger-text)]',
                                )}
                            >
                                {remainingSeconds > 0
                                    ? `Sisa ${formatCountdown(remainingSeconds)}`
                                    : 'Waktu Habis'}
                            </span>
                        )}
                    </div>

                    <h3 className="truncate font-display text-sm font-bold text-[var(--text-primary)] sm:text-[15px]">
                        {showtime?.movie.title ?? ticket.booking_code}
                    </h3>

                    {showtime && (
                        <p className="truncate text-xs text-[var(--text-secondary)]">
                            {showtime.studio.cinema.name} ·{' '}
                            {showtime.studio.name} ·{' '}
                            <strong className="font-semibold text-[var(--text-primary)]">
                                {showtime.formatted_date ?? showtime.show_date}{' '}
                                <span className="font-mono tabular-nums">
                                    {showtime.starts_at_time}
                                </span>
                            </strong>
                        </p>
                    )}

                    <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
                        {seatCodes.map((code) => (
                            <span
                                key={code}
                                className={cn(
                                    'rounded-[7px] border px-2 py-0.5 font-mono text-[11px] font-bold',
                                    isConfirmed
                                        ? 'border-[var(--status-info-border)] bg-[var(--accent-secondary-soft)] text-[var(--accent-secondary-ink)]'
                                        : 'border-[var(--border-subtle)] bg-[var(--bg-subtle)] text-[var(--text-primary)]',
                                )}
                            >
                                {code}
                            </span>
                        ))}
                        {isWaitingVerification && ticket.submitted_at && (
                            <span className="text-[11px] text-[var(--text-muted)]">
                                Diunggah {formatDateTimeId(ticket.submitted_at)}
                            </span>
                        )}
                    </div>

                    {isRejected && ticket.rejection_reason && (
                        <p className="line-clamp-1 rounded-[8px] border border-[var(--status-danger-border)] bg-[var(--status-danger-bg)] px-2.5 py-1 text-[11px] font-medium text-[var(--status-danger-text)]">
                            Alasan tolak: {ticket.rejection_reason}
                        </p>
                    )}
                </div>
            </div>

            {/* Perforated Boarding-Pass Stub */}
            <div className="relative flex items-center justify-between gap-3 border-t border-dashed border-[var(--border-control)]/50 bg-[var(--bg-elevated)] px-4 py-3.5 sm:w-52 sm:shrink-0 sm:flex-col sm:items-end sm:justify-center sm:border-t-0 sm:border-l sm:px-5 sm:py-4">
                {/* Circular Ticket Notches on Desktop (match parent --bg-seatmap) */}
                <span
                    aria-hidden="true"
                    className="hidden sm:absolute sm:-top-2.5 sm:-left-2.5 sm:block sm:h-5 sm:w-5 sm:rounded-full sm:border sm:border-[var(--border-subtle)] sm:bg-[var(--bg-seatmap)]"
                />
                <span
                    aria-hidden="true"
                    className="hidden sm:absolute sm:-bottom-2.5 sm:-left-2.5 sm:block sm:h-5 sm:w-5 sm:rounded-full sm:border sm:border-[var(--border-subtle)] sm:bg-[var(--bg-seatmap)]"
                />

                <div className="sm:text-right">
                    <p className="text-[10px] font-medium text-[var(--text-muted)]">
                        Total
                    </p>
                    <p className="font-mono text-sm font-bold text-[var(--text-primary)] tabular-nums">
                        {formatCurrency(ticket.total_amount, currency)}
                    </p>
                </div>

                {isConfirmed ? (
                    <Link
                        href={ticketShow.url(ticket.id)}
                        className="sm:w-full"
                    >
                        <Button
                            variant="accent"
                            size="sm"
                            className="sm:w-full"
                        >
                            Lihat E-Ticket
                        </Button>
                    </Link>
                ) : isPendingPayment ? (
                    <Link
                        href={bookingShow.url(ticket.id)}
                        className="sm:w-full"
                    >
                        <Button
                            variant="primary"
                            size="sm"
                            className="sm:w-full"
                        >
                            Lanjutkan Bayar
                        </Button>
                    </Link>
                ) : isWaitingVerification ? (
                    <Link
                        href={bookingShow.url(ticket.id)}
                        className="sm:w-full"
                    >
                        <Button
                            variant="secondary"
                            size="sm"
                            className="sm:w-full"
                        >
                            Pantau Status
                        </Button>
                    </Link>
                ) : (
                    <Link
                        href={ticketShow.url(ticket.id)}
                        className="sm:w-full"
                    >
                        <Button
                            variant="outline"
                            size="sm"
                            className="sm:w-full"
                        >
                            Lihat Detail
                        </Button>
                    </Link>
                )}
            </div>
        </article>
    );
}
