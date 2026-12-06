import { Head, Link, usePage } from '@inertiajs/react';
import { useMemo, useState } from 'react';
import { show as bookingShow } from '@/actions/App/Http/Controllers/Customer/BookingController';
import { index as ticketsIndex } from '@/actions/App/Http/Controllers/Customer/TicketController';
import { AppShell } from '@/components/cinema';
import {
    BOOKING_STATUS_BADGE_MAP,
    PaymentProofModal,
    formatDateTimeId,
} from '@/components/customer/payment';
import { Badge, Button } from '@/components/ui';
import { formatCurrency } from '@/lib/format';
import { home } from '@/routes';
import type { Booking, ETicket, SharedProps } from '@/types';

interface TicketShowBooking extends Booking {
    user?: {
        id: number;
        name: string;
        email: string;
    };
    showtime?: NonNullable<Booking['showtime']> & {
        ends_at_time?: string;
        formatted_date?: string;
        movie: NonNullable<Booking['showtime']>['movie'] & {
            genres?: string[];
        };
        studio: NonNullable<Booking['showtime']>['studio'] & {
            cinema: NonNullable<Booking['showtime']>['studio']['cinema'] & {
                address?: string | null;
            };
        };
    };
}

interface ETicketPayload extends ETicket {
    starts_at_time: string;
    show_date_formatted: string;
}

interface TicketShowProps {
    booking: TicketShowBooking;
    eTicket: ETicketPayload | null;
    serverNow: string;
}

/**
 * Deterministic 11x11 verification matrix SVG generated locally from the ticket code
 * so E-Tickets work offline without external QR API requests.
 */
function LocalVerificationMatrix({ seed }: { seed: string }) {
    const size = 11;

    const cells = useMemo(() => {
        const grid: boolean[] = [];
        let hash = 2166136261;

        for (let i = 0; i < seed.length; i++) {
            hash ^= seed.charCodeAt(i);
            hash = Math.imul(hash, 16777619);
        }

        for (let row = 0; row < size; row++) {
            for (let col = 0; col < size; col++) {
                const isCornerFinder =
                    (row < 3 && col < 3) ||
                    (row < 3 && col >= size - 3) ||
                    (row >= size - 3 && col < 3);

                if (isCornerFinder) {
                    const localR = row >= size - 3 ? row - (size - 3) : row;
                    const localC = col >= size - 3 ? col - (size - 3) : col;
                    grid.push(!(localR === 1 && localC === 1));
                } else {
                    hash ^= (row * 31 + col * 17) & 0xff;
                    hash = Math.imul(hash, 16777619);
                    grid.push((hash & 1) === 1);
                }
            }
        }

        return grid;
    }, [seed]);

    return (
        <svg
            width="144"
            height="144"
            viewBox={`0 0 ${size * 10} ${size * 10}`}
            role="img"
            aria-label={`Kode verifikasi ${seed}`}
            className="shrink-0 rounded-[14px] border border-[#EEF0F2] bg-white p-2 shadow-[0_6px_18px_rgba(30,40,60,0.06)]"
        >
            {cells.map((filled, index) => {
                if (!filled) {
                    return null;
                }
                const row = Math.floor(index / size);
                const col = index % size;

                return (
                    <rect
                        key={index}
                        x={col * 10 + 1}
                        y={row * 10 + 1}
                        width="8"
                        height="8"
                        rx="2"
                        fill="#23262D"
                    />
                );
            })}
        </svg>
    );
}

export default function TicketShow({ booking, eTicket }: TicketShowProps) {
    const { props } = usePage<SharedProps>();
    const [copiedCode, setCopiedCode] = useState(false);
    const [proofModalOpen, setProofModalOpen] = useState(false);

    const statusBadge = BOOKING_STATUS_BADGE_MAP[booking.status];
    const seats = booking.seats ?? [];
    const showtime = booking.showtime;
    const hasProof = Boolean(booking.latest_payment?.proof_url);

    const handlePrint = () => {
        window.print();
    };

    const handleCopyCode = (code: string) => {
        void (async () => {
            try {
                await navigator.clipboard.writeText(code);
                setCopiedCode(true);
                window.setTimeout(() => {
                    setCopiedCode(false);
                }, 2000);
            } catch {
                // Clipboard permission may be restricted in non-HTTPS environments.
            }
        })();
    };

    return (
        <AppShell
            activeNav="tickets"
            size="wide"
            viewportFit
            mainClassName="lg:overflow-hidden"
        >
            <Head
                title={
                    eTicket
                        ? `E-Ticket ${eTicket.eticket_code}`
                        : `Tiket ${booking.booking_code}`
                }
            />

            <div className="flex min-h-0 flex-1 flex-col">
                {/* Compact Header */}
                <header className="flex shrink-0 flex-wrap items-center justify-between gap-3 border-b border-[#EEF0F2] bg-white px-5 py-3.5 sm:px-7 print:hidden">
                    <div className="flex min-w-0 flex-wrap items-center gap-3">
                        <Link
                            href={ticketsIndex.url()}
                            className="inline-flex items-center gap-1 rounded-[10px] bg-[#F3F4F6] px-2.5 py-1.5 text-xs font-medium text-[#6B7078] transition-colors hover:bg-[#E8E9EC] hover:text-[#23262D]"
                        >
                            &larr; Tiket Saya
                        </Link>
                        <div className="flex min-w-0 flex-wrap items-center gap-2">
                            <h1 className="text-lg leading-6 text-[#23262D]">
                                <span className="font-bold">
                                    {eTicket ? 'E-Ticket' : 'Detail Pesanan'}
                                </span>{' '}
                                <span className="font-mono text-base font-normal text-[#6B7078]">
                                    {eTicket?.eticket_code ??
                                        booking.booking_code}
                                </span>
                            </h1>
                            <Badge
                                variant={
                                    booking.status === 'confirmed'
                                        ? 'blue'
                                        : statusBadge.variant
                                }
                            >
                                {statusBadge.label}
                            </Badge>
                        </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                        {hasProof && (
                            <Button
                                type="button"
                                variant="outline"
                                size="sm"
                                onClick={() => setProofModalOpen(true)}
                            >
                                Bukti Bayar
                            </Button>
                        )}
                        {eTicket && (
                            <Button
                                type="button"
                                variant="primary"
                                size="sm"
                                onClick={handlePrint}
                            >
                                Cetak E-Ticket
                            </Button>
                        )}
                    </div>
                </header>

                {/* Viewport-Fit Body */}
                <div className="flex scrollbar-thin min-h-0 flex-1 items-center justify-center overflow-y-auto bg-[#F8F8F9] p-4 sm:p-6 print:block print:bg-white print:p-0">
                    {booking.status === 'confirmed' && eTicket ? (
                        <div
                            data-testid="eticket-card"
                            className="grid w-full max-w-[940px] grid-cols-1 overflow-hidden rounded-[24px] border border-[#EEF0F2] bg-white shadow-[0_20px_55px_rgba(30,40,60,0.10)] lg:grid-cols-12 print:grid-cols-12 print:shadow-none"
                        >
                            {/* Left Column: Movie, Venue, Schedule, Seats & Payment Info */}
                            <div className="flex flex-col justify-between gap-5 p-5 sm:p-6 lg:col-span-7 print:col-span-7">
                                <div className="space-y-5">
                                    {/* Brand Strip */}
                                    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#EEF0F2] pb-4">
                                        <div className="flex items-center gap-2.5">
                                            <span className="inline-flex h-8 w-8 items-center justify-center rounded-[10px] bg-[#E8402F] text-xs font-bold text-white shadow-[0_6px_16px_rgba(232,64,47,0.30)]">
                                                M
                                            </span>
                                            <div>
                                                <p className="text-xs font-bold text-[#23262D]">
                                                    Cinema Ticket E-Ticket
                                                </p>
                                                <p className="text-[11px] text-[#8A8F98]">
                                                    Tiket masuk resmi
                                                    terverifikasi
                                                </p>
                                            </div>
                                        </div>

                                        <span className="inline-flex items-center rounded-[10px] bg-[#6DBFE6] px-2.5 py-1 text-[10px] font-bold tracking-wider text-white uppercase">
                                            LUNAS / BUYOUT
                                        </span>
                                    </div>

                                    {/* Movie Hero */}
                                    <div className="flex items-start gap-4">
                                        {showtime?.movie.poster_url ? (
                                            <img
                                                src={showtime.movie.poster_url}
                                                alt={eTicket.movie_title}
                                                className="h-28 w-20 shrink-0 rounded-[12px] object-cover shadow-[0_6px_18px_rgba(30,40,60,0.12)]"
                                            />
                                        ) : (
                                            <div className="flex h-28 w-20 shrink-0 items-center justify-center rounded-[12px] bg-[#EDEEF0] text-sm font-bold text-[#6B7078]">
                                                {eTicket.movie_title
                                                    .slice(0, 2)
                                                    .toUpperCase()}
                                            </div>
                                        )}

                                        <div className="min-w-0 flex-1 space-y-1.5">
                                            <h2 className="text-lg leading-snug font-bold text-[#23262D] sm:text-xl">
                                                {eTicket.movie_title}
                                            </h2>
                                            {showtime?.movie.genres &&
                                                showtime.movie.genres.length >
                                                    0 && (
                                                    <p className="text-xs text-[#8A8F98]">
                                                        {showtime.movie.genres.join(
                                                            ', ',
                                                        )}
                                                        {showtime.movie
                                                            .duration_minutes
                                                            ? ` · ${showtime.movie.duration_minutes} min`
                                                            : ''}
                                                    </p>
                                                )}

                                            <div className="grid grid-cols-1 gap-2.5 pt-2 sm:grid-cols-2">
                                                <div>
                                                    <p className="text-[10px] font-medium tracking-wider text-[#8A8F98] uppercase">
                                                        Bioskop &amp; Studio
                                                    </p>
                                                    <p className="mt-0.5 text-xs font-bold text-[#23262D]">
                                                        {eTicket.cinema_name} ·{' '}
                                                        {eTicket.studio_name}
                                                    </p>
                                                    {showtime?.studio.cinema
                                                        .city && (
                                                        <p className="text-[11px] text-[#6B7078]">
                                                            {
                                                                showtime.studio
                                                                    .cinema.city
                                                            }
                                                        </p>
                                                    )}
                                                </div>

                                                <div>
                                                    <p className="text-[10px] font-medium tracking-wider text-[#8A8F98] uppercase">
                                                        Jadwal Tayang
                                                    </p>
                                                    <p className="mt-0.5 text-xs font-bold text-[#23262D]">
                                                        {
                                                            eTicket.show_date_formatted
                                                        }
                                                    </p>
                                                    <p className="text-xs font-semibold text-[#1D7FA8]">
                                                        Pukul{' '}
                                                        {eTicket.starts_at_time}
                                                        {showtime?.ends_at_time
                                                            ? ` – ${showtime.ends_at_time}`
                                                            : ''}
                                                    </p>
                                                </div>
                                            </div>
                                        </div>
                                    </div>

                                    {/* Seats & Payment Summary Box */}
                                    <div className="grid grid-cols-1 gap-3.5 rounded-[16px] bg-[#F8F8F9] p-4 sm:grid-cols-3">
                                        <div className="sm:col-span-2">
                                            <p className="text-[10px] font-medium tracking-wider text-[#8A8F98] uppercase">
                                                Kursi Terkonfirmasi (
                                                {seats.length})
                                            </p>
                                            <div className="mt-2 flex flex-wrap gap-1.5">
                                                {seats.map((seat) => (
                                                    <span
                                                        key={seat.id}
                                                        className="inline-flex items-center gap-1.5 rounded-[9px] bg-white px-2.5 py-1 font-mono text-xs font-bold text-[#23262D] shadow-[0_2px_6px_rgba(30,40,60,0.05)]"
                                                    >
                                                        <span className="h-2 w-2 rounded-full bg-[#6DBFE6]" />
                                                        <span>
                                                            {seat.seat_code}
                                                        </span>
                                                        <span className="font-sans text-[10px] font-medium text-[#8A8F98]">
                                                            {seat.seat_type ===
                                                            'vip'
                                                                ? 'VIP'
                                                                : 'REG'}
                                                        </span>
                                                    </span>
                                                ))}
                                            </div>
                                        </div>

                                        <div className="sm:text-right">
                                            <p className="text-[10px] font-medium tracking-wider text-[#8A8F98] uppercase">
                                                Total Dibayar
                                            </p>
                                            <p className="mt-1 text-base font-bold text-[#23262D] tabular-nums">
                                                {formatCurrency(
                                                    eTicket.total_amount,
                                                    props.currency,
                                                )}
                                            </p>
                                            <p className="text-[11px] text-[#8A8F98]">
                                                a.n. {eTicket.holder_name}
                                            </p>
                                        </div>
                                    </div>
                                </div>

                                {/* Bottom Utility Links */}
                                <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#EEF0F2] pt-3.5 text-xs print:hidden">
                                    <Link
                                        href={bookingShow.url(booking.id)}
                                        className="font-medium text-[#6B7078] transition-colors hover:text-[#23262D]"
                                    >
                                        Lihat Rincian Pembayaran &rarr;
                                    </Link>

                                    {hasProof && (
                                        <button
                                            type="button"
                                            onClick={() =>
                                                setProofModalOpen(true)
                                            }
                                            className="cursor-pointer font-semibold text-[#1D7FA8] focus-ring-blue hover:underline"
                                        >
                                            Pratinjau Bukti Bayar
                                        </button>
                                    )}
                                </div>
                            </div>

                            {/* Right Column: Prominent E-Ticket Code + Scannable Matrix + Actions */}
                            <div className="relative flex flex-col items-center justify-between gap-4 border-t-2 border-dashed border-[#E6E8EB] bg-[#F8F8F9]/75 p-5 text-center sm:p-6 lg:col-span-5 lg:border-t-0 lg:border-l-2 print:col-span-5 print:border-t-0 print:border-l-2">
                                {/* Ticket Perforation Notches */}
                                <span
                                    aria-hidden="true"
                                    className="hidden lg:absolute lg:-top-3 lg:-left-3 lg:block lg:h-6 lg:w-6 lg:rounded-full lg:border lg:border-[#EEF0F2] lg:bg-[#F8F8F9] print:hidden"
                                />
                                <span
                                    aria-hidden="true"
                                    className="hidden lg:absolute lg:-bottom-3 lg:-left-3 lg:block lg:h-6 lg:w-6 lg:rounded-full lg:border lg:border-[#EEF0F2] lg:bg-[#F8F8F9] print:hidden"
                                />

                                <div className="space-y-1">
                                    <p className="text-[10px] font-semibold tracking-wider text-[#8A8F98] uppercase">
                                        Kode E-Ticket
                                    </p>
                                    <p className="font-mono text-xl font-bold tracking-wider text-[#23262D]">
                                        {eTicket.eticket_code}
                                    </p>
                                    <p className="font-mono text-[11px] text-[#6B7078]">
                                        Booking: {eTicket.booking_code}
                                    </p>
                                </div>

                                <LocalVerificationMatrix
                                    seed={`${eTicket.eticket_code}|${eTicket.booking_code}`}
                                />

                                <div className="w-full space-y-3">
                                    <div className="space-y-0.5 text-[11px] text-[#6B7078]">
                                        <p>
                                            Disetujui:{' '}
                                            <strong className="font-semibold text-[#23262D]">
                                                {formatDateTimeId(
                                                    eTicket.confirmed_at,
                                                )}
                                            </strong>
                                        </p>
                                        <p className="text-[#8A8F98]">
                                            Tunjukkan kode ini kepada petugas
                                            pintu studio saat masuk.
                                        </p>
                                    </div>

                                    <div className="flex flex-wrap items-center justify-center gap-2 print:hidden">
                                        <Button
                                            type="button"
                                            variant="secondary"
                                            size="sm"
                                            onClick={() =>
                                                handleCopyCode(
                                                    eTicket.eticket_code,
                                                )
                                            }
                                        >
                                            {copiedCode
                                                ? 'Kode Tersalin!'
                                                : 'Salin Kode'}
                                        </Button>
                                        <Button
                                            type="button"
                                            variant="primary"
                                            size="sm"
                                            onClick={handlePrint}
                                        >
                                            Cetak / PDF
                                        </Button>
                                    </div>
                                </div>
                            </div>
                        </div>
                    ) : (
                        /* Non-confirmed states (rejected, pending_payment, waiting_verification, expired, cancelled) */
                        <div className="grid w-full max-w-[880px] grid-cols-1 overflow-hidden rounded-[24px] border border-[#EEF0F2] bg-white shadow-[0_16px_45px_rgba(30,40,60,0.08)] lg:grid-cols-12">
                            {/* Left Summary */}
                            <div className="flex flex-col justify-between gap-4 border-b border-[#EEF0F2] bg-[#F8F8F9]/60 p-5 sm:p-6 lg:col-span-5 lg:border-r lg:border-b-0">
                                <div className="space-y-4">
                                    <div className="flex items-center justify-between gap-2">
                                        <span className="font-mono text-xs font-semibold text-[#6B7078]">
                                            {booking.booking_code}
                                        </span>
                                        <Badge variant={statusBadge.variant}>
                                            {statusBadge.label}
                                        </Badge>
                                    </div>

                                    {showtime && (
                                        <div className="flex items-start gap-3.5">
                                            {showtime.movie.poster_url ? (
                                                <img
                                                    src={
                                                        showtime.movie
                                                            .poster_url
                                                    }
                                                    alt={showtime.movie.title}
                                                    className="h-24 w-16 shrink-0 rounded-[10px] object-cover shadow-[0_4px_12px_rgba(30,40,60,0.08)]"
                                                />
                                            ) : (
                                                <div className="flex h-24 w-16 shrink-0 items-center justify-center rounded-[10px] bg-[#E8E9EC] text-xs font-bold text-[#6B7078]">
                                                    {showtime.movie.title
                                                        .slice(0, 2)
                                                        .toUpperCase()}
                                                </div>
                                            )}

                                            <div className="min-w-0 space-y-1">
                                                <h2 className="text-sm leading-snug font-bold text-[#23262D]">
                                                    {showtime.movie.title}
                                                </h2>
                                                <p className="text-xs text-[#6B7078]">
                                                    {
                                                        showtime.studio.cinema
                                                            .name
                                                    }{' '}
                                                    · {showtime.studio.name}
                                                </p>
                                                <p className="text-xs font-semibold text-[#23262D]">
                                                    {showtime.formatted_date ??
                                                        showtime.show_date}{' '}
                                                    · {showtime.starts_at_time}
                                                </p>
                                            </div>
                                        </div>
                                    )}

                                    <div className="space-y-1.5">
                                        <p className="text-[11px] font-medium text-[#8A8F98]">
                                            Kursi ({seats.length})
                                        </p>
                                        <div className="flex flex-wrap gap-1.5">
                                            {seats.map((seat) => (
                                                <span
                                                    key={seat.id}
                                                    className="rounded-[8px] bg-white px-2.5 py-1 font-mono text-xs font-bold text-[#23262D] shadow-[0_1px_4px_rgba(30,40,60,0.05)]"
                                                >
                                                    {seat.seat_code}
                                                </span>
                                            ))}
                                        </div>
                                    </div>
                                </div>

                                <div className="border-t border-[#EEF0F2] pt-3">
                                    <p className="text-[11px] text-[#8A8F98]">
                                        Total Tagihan
                                    </p>
                                    <p className="text-lg font-bold text-[#23262D] tabular-nums">
                                        {formatCurrency(
                                            booking.total_amount,
                                            props.currency,
                                        )}
                                    </p>
                                </div>
                            </div>

                            {/* Right Status Details */}
                            <div className="flex flex-col justify-between gap-5 p-5 sm:p-6 lg:col-span-7">
                                <div className="space-y-4">
                                    <div>
                                        <h2 className="text-base font-bold text-[#23262D]">
                                            {booking.status === 'rejected'
                                                ? 'Pembayaran Ditolak Admin'
                                                : booking.status ===
                                                    'pending_payment'
                                                  ? 'Menunggu Pembayaran Manual'
                                                  : booking.status ===
                                                      'waiting_verification'
                                                    ? 'Menunggu Verifikasi Admin'
                                                    : booking.status ===
                                                        'expired'
                                                      ? 'Pesanan Kedaluwarsa'
                                                      : 'Pesanan Dibatalkan'}
                                        </h2>
                                        <p className="mt-1 text-xs leading-relaxed text-[#6B7078]">
                                            {booking.status === 'rejected'
                                                ? `Pesanan ${booking.booking_code} tidak dapat dikonfirmasi dan kursi telah dilepas kembali ke peta kursi.`
                                                : booking.status ===
                                                    'pending_payment'
                                                  ? 'Silakan selesaikan transfer manual dan unggah bukti pembayaran sebelum waktu hold 15 menit berakhir.'
                                                  : booking.status ===
                                                      'waiting_verification'
                                                    ? 'Bukti pembayaran Anda telah diterima dan sedang dalam antrean verifikasi Admin. Kursi Anda tetap terkunci aman.'
                                                    : 'Kursi dari pesanan ini telah dilepas kembali agar dapat dipesan ulang.'}
                                        </p>
                                    </div>

                                    {booking.status === 'rejected' && (
                                        <div
                                            data-testid="rejection-reason-box"
                                            className="rounded-[16px] border border-[#E8402F]/25 bg-[#FFF5F4] p-4"
                                        >
                                            <p className="text-[11px] font-semibold tracking-wider text-[#B83225] uppercase">
                                                Alasan Penolakan Admin
                                            </p>
                                            <p className="mt-1.5 text-sm leading-relaxed font-medium text-[#23262D]">
                                                {booking.rejection_reason ??
                                                    'Bukti pembayaran tidak dapat diverifikasi.'}
                                            </p>
                                            {booking.verified_at && (
                                                <p className="mt-2 text-[11px] text-[#8A8F98]">
                                                    Diputuskan pada{' '}
                                                    {formatDateTimeId(
                                                        booking.verified_at,
                                                    )}
                                                </p>
                                            )}
                                        </div>
                                    )}

                                    {hasProof && (
                                        <div className="flex items-center justify-between gap-3 rounded-[14px] bg-[#F8F8F9] px-4 py-3 text-xs">
                                            <div className="min-w-0">
                                                <p className="font-semibold text-[#23262D]">
                                                    Bukti Pembayaran Tersedia
                                                </p>
                                                <p className="truncate text-[11px] text-[#8A8F98]">
                                                    {
                                                        booking.latest_payment
                                                            ?.payment_method_snapshot
                                                            .name
                                                    }
                                                </p>
                                            </div>
                                            <Button
                                                type="button"
                                                variant="outline"
                                                size="sm"
                                                onClick={() =>
                                                    setProofModalOpen(true)
                                                }
                                            >
                                                Lihat Bukti
                                            </Button>
                                        </div>
                                    )}
                                </div>

                                <div className="flex flex-wrap items-center gap-2.5 border-t border-[#EEF0F2] pt-4">
                                    {booking.status === 'pending_payment' ||
                                    booking.status ===
                                        'waiting_verification' ? (
                                        <Link
                                            href={bookingShow.url(booking.id)}
                                        >
                                            <Button variant="primary" size="md">
                                                {booking.status ===
                                                'pending_payment'
                                                    ? 'Lanjutkan Pembayaran'
                                                    : 'Lihat Status Pembayaran'}
                                            </Button>
                                        </Link>
                                    ) : (
                                        <Link href={home.url()}>
                                            <Button variant="primary" size="md">
                                                Pesan Kursi Baru
                                            </Button>
                                        </Link>
                                    )}

                                    <Link href={ticketsIndex.url()}>
                                        <Button variant="secondary" size="md">
                                            Kembali ke Tiket Saya
                                        </Button>
                                    </Link>
                                </div>
                            </div>
                        </div>
                    )}
                </div>
            </div>

            {/* Modal Pratinjau Bukti Pembayaran */}
            <PaymentProofModal
                open={proofModalOpen}
                onClose={() => setProofModalOpen(false)}
                payment={booking.latest_payment ?? null}
                bookingCode={booking.booking_code}
                currency={props.currency}
            />
        </AppShell>
    );
}
