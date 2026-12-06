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
                'relative flex flex-col overflow-hidden rounded-[18px] border bg-white shadow-[0_8px_24px_rgba(30,40,60,0.05)] transition-shadow hover:shadow-[0_12px_28px_rgba(30,40,60,0.08)] sm:flex-row',
                isConfirmed ? 'border-[#6DBFE6]/45' : 'border-[#EEF0F2]',
            )}
        >
            {/* Left Accent Bar */}
            <div
                aria-hidden="true"
                className={cn(
                    'h-1.5 w-full shrink-0 sm:h-auto sm:w-1.5',
                    isConfirmed
                        ? 'bg-[#6DBFE6]'
                        : isPendingPayment
                          ? 'bg-amber-400'
                          : isWaitingVerification
                            ? 'bg-[#3FA9D8]'
                            : isRejected
                              ? 'bg-[#E8402F]'
                              : 'bg-[#D5D8DD]',
                )}
            />

            {/* Main Boarding Pass Body */}
            <div className="flex min-w-0 flex-1 items-start gap-3.5 p-4">
                {showtime?.movie.poster_url ? (
                    <img
                        src={showtime.movie.poster_url}
                        alt={showtime.movie.title}
                        className="h-20 w-14 shrink-0 rounded-[10px] object-cover shadow-[0_4px_12px_rgba(30,40,60,0.08)]"
                    />
                ) : (
                    <div className="flex h-20 w-14 shrink-0 items-center justify-center rounded-[10px] bg-[#EDEEF0] text-xs font-bold text-[#6B7078]">
                        {(showtime?.movie.title ?? 'CT')
                            .slice(0, 2)
                            .toUpperCase()}
                    </div>
                )}

                <div className="min-w-0 flex-1 space-y-1.5">
                    <div className="flex flex-wrap items-center gap-1.5">
                        <Badge variant={isConfirmed ? 'blue' : badge.variant}>
                            {badge.label}
                        </Badge>
                        {isConfirmed && ticket.eticket_code ? (
                            <span className="font-mono text-xs font-bold text-[#1D7FA8]">
                                {ticket.eticket_code}
                            </span>
                        ) : (
                            <span className="font-mono text-xs font-semibold text-[#6B7078]">
                                {ticket.booking_code}
                            </span>
                        )}
                        {isPendingPayment && (
                            <span
                                className={cn(
                                    'rounded-[8px] px-2 py-0.5 font-mono text-[11px] font-bold tabular-nums',
                                    remainingSeconds > 0
                                        ? 'bg-amber-50 text-amber-800'
                                        : 'bg-[#FFF5F4] text-[#C42D1E]',
                                )}
                            >
                                {remainingSeconds > 0
                                    ? `Sisa ${formatCountdown(remainingSeconds)}`
                                    : 'Waktu Habis'}
                            </span>
                        )}
                    </div>

                    <h3 className="truncate text-sm font-bold text-[#23262D] sm:text-[15px]">
                        {showtime?.movie.title ?? ticket.booking_code}
                    </h3>

                    {showtime && (
                        <p className="truncate text-xs text-[#6B7078]">
                            {showtime.studio.cinema.name} ·{' '}
                            {showtime.studio.name} ·{' '}
                            <strong className="font-semibold text-[#23262D]">
                                {showtime.formatted_date ?? showtime.show_date}{' '}
                                {showtime.starts_at_time}
                            </strong>
                        </p>
                    )}

                    <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
                        {seatCodes.map((code) => (
                            <span
                                key={code}
                                className={cn(
                                    'rounded-[7px] px-2 py-0.5 font-mono text-[11px] font-bold',
                                    isConfirmed
                                        ? 'bg-[#6DBFE6]/15 text-[#1D7FA8]'
                                        : 'bg-[#F3F4F6] text-[#23262D]',
                                )}
                            >
                                {code}
                            </span>
                        ))}
                        {isWaitingVerification && ticket.submitted_at && (
                            <span className="text-[11px] text-[#8A8F98]">
                                Diunggah {formatDateTimeId(ticket.submitted_at)}
                            </span>
                        )}
                    </div>

                    {isRejected && ticket.rejection_reason && (
                        <p className="line-clamp-1 rounded-[8px] bg-[#FFF5F4] px-2.5 py-1 text-[11px] font-medium text-[#B83225]">
                            Alasan tolak: {ticket.rejection_reason}
                        </p>
                    )}
                </div>
            </div>

            {/* Perforated Boarding-Pass Stub */}
            <div className="relative flex items-center justify-between gap-3 border-t border-dashed border-[#E6E8EB] bg-[#F8F8F9]/60 px-4 py-3 sm:w-48 sm:shrink-0 sm:flex-col sm:items-end sm:justify-center sm:border-t-0 sm:border-l sm:px-4 sm:py-4">
                {/* Circular Ticket Notches on Desktop */}
                <span
                    aria-hidden="true"
                    className="hidden sm:absolute sm:-top-2.5 sm:-left-2.5 sm:block sm:h-5 sm:w-5 sm:rounded-full sm:border sm:border-[#EEF0F2] sm:bg-[#F8F8F9]"
                />
                <span
                    aria-hidden="true"
                    className="hidden sm:absolute sm:-bottom-2.5 sm:-left-2.5 sm:block sm:h-5 sm:w-5 sm:rounded-full sm:border sm:border-[#EEF0F2] sm:bg-[#F8F8F9]"
                />

                <div className="sm:text-right">
                    <p className="text-[10px] text-[#8A8F98]">Total</p>
                    <p className="text-sm font-bold text-[#23262D] tabular-nums">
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
