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

    return (
        <aside className="flex flex-col gap-3.5 rounded-[20px] border border-[#EEF0F2] bg-white p-4 shadow-[0_10px_30px_rgba(30,40,60,0.05)] sm:p-5 lg:h-full lg:min-h-0">
            {/* Hold 15-Minute Countdown Banner */}
            {isPendingPayment ? (
                <div
                    aria-live="polite"
                    data-testid="hold-countdown-banner"
                    className={cn(
                        'rounded-[16px] border px-4 py-3 transition-colors',
                        isHoldExpired
                            ? 'border-[#E8402F]/35 bg-[#FFF5F4]'
                            : isUrgent
                              ? 'border-amber-300/80 bg-amber-50'
                              : 'border-[#6DBFE6]/40 bg-[#6DBFE6]/10',
                    )}
                >
                    <div className="flex items-center justify-between gap-3">
                        <div className="min-w-0">
                            <p
                                className={cn(
                                    'text-[11px] font-semibold',
                                    isHoldExpired
                                        ? 'text-[#C42D1E]'
                                        : isUrgent
                                          ? 'text-amber-800'
                                          : 'text-[#1D7FA8]',
                                )}
                            >
                                {isHoldExpired
                                    ? 'Waktu Hold 15 Menit Habis'
                                    : isUrgent
                                      ? 'Segera Selesaikan Pembayaran'
                                      : 'Sisa Waktu Hold Kursi'}
                            </p>
                            <p className="mt-0.5 text-[11px] text-[#6B7078]">
                                {isHoldExpired
                                    ? 'Kursi akan dilepas otomatis oleh sistem.'
                                    : 'Kursi terkunci selama 15 menit.'}
                            </p>
                        </div>

                        <div
                            className={cn(
                                'shrink-0 rounded-[12px] bg-white px-3 py-1.5 font-mono text-xl leading-none font-bold tabular-nums shadow-[0_2px_8px_rgba(30,40,60,0.06)]',
                                isHoldExpired
                                    ? 'text-[#C42D1E]'
                                    : isUrgent
                                      ? 'text-amber-800'
                                      : 'text-[#1D7FA8]',
                            )}
                        >
                            {formatCountdown(remainingSeconds)}
                        </div>
                    </div>

                    <div className="mt-2.5 h-1.5 w-full overflow-hidden rounded-full bg-white/80">
                        <div
                            className={cn(
                                'h-full rounded-full transition-all duration-500 ease-out',
                                isHoldExpired
                                    ? 'bg-[#E8402F]'
                                    : isUrgent
                                      ? 'bg-amber-500'
                                      : 'bg-[#3FA9D8]',
                            )}
                            style={{ width: `${progressPercent}%` }}
                        />
                    </div>
                </div>
            ) : booking.status === 'waiting_verification' ? (
                <div className="flex items-center justify-between gap-3 rounded-[16px] border border-[#6DBFE6]/40 bg-[#6DBFE6]/10 px-4 py-3">
                    <div>
                        <p className="text-xs font-bold text-[#1D7FA8]">
                            Hold Timer Dihentikan
                        </p>
                        <p className="mt-0.5 text-[11px] text-[#6B7078]">
                            Kursi Anda terkunci aman menunggu verifikasi Admin.
                        </p>
                    </div>
                    <Badge variant="blue">Antrean FIFO</Badge>
                </div>
            ) : booking.status === 'confirmed' ? (
                <div className="flex items-center justify-between gap-3 rounded-[16px] border border-emerald-200 bg-emerald-50 px-4 py-3">
                    <div>
                        <p className="text-xs font-bold text-emerald-800">
                            Pembayaran Terkonfirmasi
                        </p>
                        <p className="mt-0.5 text-[11px] text-emerald-700">
                            E-Ticket siap digunakan di pintu studio.
                        </p>
                    </div>
                    <Badge variant="success">LUNAS</Badge>
                </div>
            ) : (
                <div className="flex items-center justify-between gap-3 rounded-[16px] border border-[#EEF0F2] bg-[#F8F8F9] px-4 py-3">
                    <div>
                        <p className="text-xs font-bold text-[#23262D]">
                            {booking.status === 'rejected'
                                ? 'Pembayaran Ditolak'
                                : booking.status === 'expired'
                                  ? 'Pesanan Kedaluwarsa'
                                  : 'Pesanan Dibatalkan'}
                        </p>
                        <p className="mt-0.5 text-[11px] text-[#6B7078]">
                            Kursi telah dilepas kembali ke peta kursi.
                        </p>
                    </div>
                </div>
            )}

            {/* Movie Poster + Venue + Schedule */}
            {showtime && (
                <div className="flex items-start gap-3.5 rounded-[16px] bg-[#F8F8F9] p-3">
                    {showtime.movie.poster_url ? (
                        <img
                            src={showtime.movie.poster_url}
                            alt={showtime.movie.title}
                            className="h-20 w-14 shrink-0 rounded-[10px] object-cover shadow-[0_4px_12px_rgba(30,40,60,0.10)]"
                        />
                    ) : (
                        <div className="flex h-20 w-14 shrink-0 items-center justify-center rounded-[10px] bg-[#E8E9EC] text-xs font-bold text-[#6B7078]">
                            {showtime.movie.title.slice(0, 2).toUpperCase()}
                        </div>
                    )}

                    <div className="min-w-0 flex-1 space-y-1">
                        <h2 className="line-clamp-2 text-sm leading-5 font-bold text-[#23262D]">
                            {showtime.movie.title}
                        </h2>
                        <p className="truncate text-xs text-[#6B7078]">
                            {showtime.studio.cinema.name} ·{' '}
                            {showtime.studio.name}
                        </p>
                        <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
                            <span className="rounded-[8px] bg-white px-2 py-0.5 text-[11px] font-semibold text-[#23262D] shadow-[0_1px_4px_rgba(30,40,60,0.05)]">
                                {showtime.show_date} · {showtime.starts_at_time}
                            </span>
                            {showtime.movie.duration_minutes && (
                                <span className="text-[11px] text-[#8A8F98]">
                                    {showtime.movie.duration_minutes} mnt
                                </span>
                            )}
                        </div>
                    </div>
                </div>
            )}

            {/* Locked Seat Badges */}
            <div className="flex min-h-0 flex-1 flex-col space-y-2">
                <div className="flex items-center justify-between">
                    <p className="text-xs font-semibold text-[#23262D]">
                        Kursi Terkunci ({seats.length})
                    </p>
                    <span className="font-mono text-[11px] text-[#8A8F98]">
                        {booking.booking_code}
                    </span>
                </div>

                <div className="flex scrollbar-thin flex-wrap content-start gap-1.5 overflow-y-auto pr-0.5">
                    {seats.map((seat) => (
                        <div
                            key={seat.id}
                            className="inline-flex items-center gap-1.5 rounded-[10px] border border-[#EEF0F2] bg-[#F8F8F9] px-2.5 py-1.5 text-xs"
                        >
                            <span
                                className={cn(
                                    'h-2 w-2 rounded-full',
                                    seat.seat_type === 'vip'
                                        ? 'bg-[#3FA9D8]'
                                        : 'bg-[#E8402F]',
                                )}
                                aria-hidden="true"
                            />
                            <span className="font-mono font-bold text-[#23262D]">
                                {seat.seat_code}
                            </span>
                            <span className="text-[10px] font-medium text-[#8A8F98]">
                                {seat.seat_type === 'vip' ? 'VIP' : 'REG'}
                            </span>
                            <span className="text-[11px] font-semibold text-[#6B7078]">
                                {formatCurrency(seat.unit_price, currency)}
                            </span>
                        </div>
                    ))}
                </div>
            </div>

            {/* Total Breakdown & Copy Nominal */}
            <div className="mt-auto space-y-3 border-t border-[#EEF0F2] pt-3.5">
                <div className="flex items-center justify-between gap-3">
                    <div>
                        <p className="text-[11px] text-[#8A8F98]">
                            Total Tagihan ({seats.length} kursi)
                        </p>
                        <p className="text-xl leading-tight font-bold text-[#23262D] tabular-nums">
                            {formatCurrency(booking.total_amount, currency)}
                        </p>
                    </div>

                    <Button
                        type="button"
                        variant="secondary"
                        size="sm"
                        onClick={() =>
                            onCopy('total-amount', String(booking.total_amount))
                        }
                    >
                        {copiedKey === 'total-amount'
                            ? 'Nominal Tersalin'
                            : 'Salin Nominal'}
                    </Button>
                </div>

                <div className="flex items-center justify-between gap-2 border-t border-[#EEF0F2] pt-3">
                    <Link
                        href={home.url()}
                        className="text-xs font-medium text-[#6B7078] transition-colors hover:text-[#23262D]"
                    >
                        &larr; Kembali ke Beranda
                    </Link>

                    {isPendingPayment && (
                        <button
                            type="button"
                            onClick={onOpenCancelModal}
                            className="cursor-pointer rounded-[8px] px-2.5 py-1 text-xs font-semibold text-[#C42D1E] focus-ring-blue transition-colors hover:bg-[#FFF5F4]"
                        >
                            Batalkan Pesanan
                        </button>
                    )}
                </div>
            </div>
        </aside>
    );
}
