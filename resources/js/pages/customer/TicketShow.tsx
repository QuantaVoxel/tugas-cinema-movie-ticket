import { Head, Link } from '@inertiajs/react';
import { useMemo } from 'react';
import { show as bookingShow } from '@/actions/App/Http/Controllers/Customer/BookingController';
import { index as ticketsIndex } from '@/actions/App/Http/Controllers/Customer/TicketController';
import { AppShell } from '@/components/cinema';
import {
    Badge,
    Button,
    Card,
    CardContent,
    CardDescription,
    CardHeader,
    CardTitle,
    type BadgeVariant,
} from '@/components/ui';
import { formatCurrency } from '@/lib/format';
import { home } from '@/routes';
import type { Booking, BookingStatus, ETicket } from '@/types';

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

const STATUS_BADGE_MAP: Record<
    BookingStatus,
    { label: string; variant: BadgeVariant }
> = {
    pending_payment: { label: 'Menunggu Pembayaran', variant: 'warning' },
    waiting_verification: {
        label: 'Menunggu Verifikasi Admin',
        variant: 'blue',
    },
    confirmed: { label: 'LUNAS / BUYOUT', variant: 'blue' },
    rejected: { label: 'Ditolak Admin', variant: 'red' },
    expired: { label: 'Kedaluwarsa', variant: 'muted' },
    cancelled: { label: 'Dibatalkan', variant: 'muted' },
};

function formatDateTime(isoString: string | null): string {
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

/**
 * Deterministic 9x9 verification matrix SVG generated locally from the ticket code
 * so E-Tickets work offline without external QR API requests.
 */
function LocalVerificationMatrix({ seed }: { seed: string }) {
    const cells = useMemo(() => {
        const size = 9;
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
            width="84"
            height="84"
            viewBox="0 0 90 90"
            role="img"
            aria-label={`Kode verifikasi ${seed}`}
            className="shrink-0 rounded-[12px] border border-[#EEF0F2] bg-white p-1.5"
        >
            {cells.map((filled, index) => {
                if (!filled) {
                    return null;
                }
                const row = Math.floor(index / 9);
                const col = index % 9;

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
    const statusBadge = STATUS_BADGE_MAP[booking.status];
    const seats = booking.seats ?? [];
    const showtime = booking.showtime;

    const handlePrint = () => {
        window.print();
    };

    return (
        <AppShell activeNav="tickets">
            <Head
                title={
                    eTicket
                        ? `E-Ticket ${eTicket.eticket_code}`
                        : `Tiket ${booking.booking_code}`
                }
            />

            <div className="flex flex-1 flex-col">
                <header className="flex flex-wrap items-center justify-between gap-4 border-b border-[#EEF0F2] px-6 py-6 sm:px-10 print:hidden">
                    <div className="space-y-1">
                        <Link
                            href={ticketsIndex.url()}
                            className="inline-flex items-center gap-1.5 text-xs font-medium text-[#6B7078] hover:text-[#23262D]"
                        >
                            &larr; Kembali ke Tiket Saya
                        </Link>
                        <div className="flex flex-wrap items-center gap-2.5">
                            <h1 className="text-xl leading-7 text-[#23262D]">
                                <span className="font-bold">
                                    {eTicket ? 'E-Ticket' : 'Detail Pesanan'}
                                </span>{' '}
                                <span className="font-mono font-normal text-[#6B7078]">
                                    {eTicket?.eticket_code ??
                                        booking.booking_code}
                                </span>
                            </h1>
                            <Badge variant={statusBadge.variant}>
                                {statusBadge.label}
                            </Badge>
                        </div>
                    </div>

                    {eTicket && (
                        <div className="flex items-center gap-2">
                            <Button
                                type="button"
                                variant="primary"
                                size="sm"
                                onClick={handlePrint}
                            >
                                Cetak E-Ticket
                            </Button>
                        </div>
                    )}
                </header>

                <div className="flex-1 space-y-6 bg-[#F8F8F9] px-6 py-6 sm:px-10 sm:py-8 print:bg-white print:p-0">
                    {booking.status === 'confirmed' && eTicket ? (
                        <div
                            data-testid="eticket-card"
                            className="mx-auto max-w-[680px] overflow-hidden rounded-[24px] border border-[#EEF0F2] bg-white shadow-[0_20px_55px_rgba(30,40,60,0.10)] print:shadow-none"
                        >
                            {/* Top Brand Strip */}
                            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#EEF0F2] bg-white px-6 py-5 sm:px-8">
                                <div className="flex items-center gap-3">
                                    <span className="inline-flex h-9 w-9 items-center justify-center rounded-[12px] bg-[#E8402F] text-sm font-bold text-white shadow-[0_8px_20px_rgba(232,64,47,0.32)]">
                                        M
                                    </span>
                                    <div>
                                        <p className="text-xs font-bold text-[#23262D]">
                                            Cinema Ticket E-Ticket
                                        </p>
                                        <p className="text-[11px] text-[#8A8F98]">
                                            Tiket masuk resmi terverifikasi
                                        </p>
                                    </div>
                                </div>

                                <span className="inline-flex items-center rounded-[10px] bg-[#6DBFE6] px-3 py-1.5 text-[11px] font-bold tracking-wider text-white uppercase">
                                    LUNAS / BUYOUT
                                </span>
                            </div>

                            {/* Movie & Venue Hero */}
                            <div className="space-y-6 px-6 py-6 sm:px-8">
                                <div className="flex flex-col gap-5 sm:flex-row sm:items-start">
                                    {showtime?.movie.poster_url ? (
                                        <img
                                            src={showtime.movie.poster_url}
                                            alt={eTicket.movie_title}
                                            className="h-36 w-24 shrink-0 rounded-[14px] object-cover shadow-[0_6px_18px_rgba(30,40,60,0.12)]"
                                        />
                                    ) : (
                                        <div className="flex h-36 w-24 shrink-0 items-center justify-center rounded-[14px] bg-[#EDEEF0] text-sm font-bold text-[#6B7078]">
                                            {eTicket.movie_title
                                                .slice(0, 2)
                                                .toUpperCase()}
                                        </div>
                                    )}

                                    <div className="min-w-0 flex-1 space-y-2">
                                        <h2 className="text-xl leading-tight font-bold text-[#23262D]">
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

                                        <div className="grid grid-cols-1 gap-3 pt-2 sm:grid-cols-2">
                                            <div>
                                                <p className="text-[10px] font-medium tracking-wider text-[#8A8F98] uppercase">
                                                    Lokasi &amp; Studio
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
                                                    Tanggal &amp; Jam Tayang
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

                                {/* Seats & Total */}
                                <div className="grid grid-cols-1 gap-4 rounded-[18px] bg-[#F8F8F9] p-4 sm:grid-cols-3">
                                    <div className="sm:col-span-2">
                                        <p className="text-[10px] font-medium tracking-wider text-[#8A8F98] uppercase">
                                            Kursi Terkonfirmasi ({seats.length})
                                        </p>
                                        <div className="mt-2 flex flex-wrap gap-2">
                                            {seats.map((seat) => (
                                                <span
                                                    key={seat.id}
                                                    className="inline-flex items-center gap-1.5 rounded-[10px] bg-white px-3 py-1.5 font-mono text-xs font-bold text-[#23262D] shadow-[0_2px_8px_rgba(30,40,60,0.05)]"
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
                                        <p className="mt-1.5 text-lg font-bold text-[#23262D]">
                                            {formatCurrency(
                                                eTicket.total_amount,
                                            )}
                                        </p>
                                        <p className="text-[11px] text-[#8A8F98]">
                                            a.n. {eTicket.holder_name}
                                        </p>
                                    </div>
                                </div>
                            </div>

                            {/* Ticket Perforation Divider */}
                            <div className="relative flex items-center px-6">
                                <span
                                    aria-hidden="true"
                                    className="absolute -left-3 h-6 w-6 rounded-full bg-[#F8F8F9] print:hidden"
                                />
                                <div className="w-full border-t-2 border-dashed border-[#E6E8EB]" />
                                <span
                                    aria-hidden="true"
                                    className="absolute -right-3 h-6 w-6 rounded-full bg-[#F8F8F9] print:hidden"
                                />
                            </div>

                            {/* Codes & Local Matrix */}
                            <div className="flex flex-col items-start justify-between gap-4 px-6 py-5 sm:flex-row sm:items-center sm:px-8">
                                <div className="space-y-2">
                                    <div>
                                        <p className="text-[10px] font-medium tracking-wider text-[#8A8F98] uppercase">
                                            Kode E-Ticket
                                        </p>
                                        <p className="font-mono text-lg font-bold tracking-wide text-[#23262D]">
                                            {eTicket.eticket_code}
                                        </p>
                                    </div>
                                    <div className="flex flex-wrap items-center gap-4 text-[11px] text-[#6B7078]">
                                        <span>
                                            Booking:{' '}
                                            <strong className="font-mono text-[#23262D]">
                                                {eTicket.booking_code}
                                            </strong>
                                        </span>
                                        <span>
                                            Disetujui:{' '}
                                            <strong className="text-[#23262D]">
                                                {formatDateTime(
                                                    eTicket.confirmed_at,
                                                )}
                                            </strong>
                                        </span>
                                    </div>
                                    <p className="text-[11px] text-[#8A8F98]">
                                        Tunjukkan kode E-Ticket ini kepada
                                        petugas pintu studio saat masuk.
                                    </p>
                                </div>

                                <LocalVerificationMatrix
                                    seed={`${eTicket.eticket_code}|${eTicket.booking_code}`}
                                />
                            </div>
                        </div>
                    ) : booking.status === 'rejected' ? (
                        <Card elevated className="mx-auto max-w-[680px]">
                            <CardHeader>
                                <div>
                                    <CardTitle>
                                        Pembayaran Ditolak Admin
                                    </CardTitle>
                                    <CardDescription>
                                        Pesanan {booking.booking_code} tidak
                                        dapat dikonfirmasi dan kursi telah
                                        dilepas kembali.
                                    </CardDescription>
                                </div>
                                <Badge variant="red">Ditolak Admin</Badge>
                            </CardHeader>

                            <CardContent className="space-y-4">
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
                                            {formatDateTime(
                                                booking.verified_at,
                                            )}
                                        </p>
                                    )}
                                </div>

                                {showtime && (
                                    <div className="rounded-[16px] bg-[#F8F8F9] p-4 text-xs">
                                        <p className="font-bold text-[#23262D]">
                                            {showtime.movie.title}
                                        </p>
                                        <p className="mt-0.5 text-[#6B7078]">
                                            {showtime.studio.cinema.name} ·{' '}
                                            {showtime.studio.name} ·{' '}
                                            {showtime.show_date}{' '}
                                            {showtime.starts_at_time}
                                        </p>
                                        <p className="mt-1 text-[#8A8F98]">
                                            Kursi sebelumnya:{' '}
                                            {seats
                                                .map((s) => s.seat_code)
                                                .join(', ')}{' '}
                                            (telah kembali AVAILABLE)
                                        </p>
                                    </div>
                                )}

                                <div className="flex flex-wrap items-center gap-3 pt-2">
                                    <Link href={home.url()}>
                                        <Button variant="primary" size="md">
                                            Pesan Kursi Baru
                                        </Button>
                                    </Link>
                                    <Link href={ticketsIndex.url()}>
                                        <Button variant="secondary" size="md">
                                            Kembali ke Tiket Saya
                                        </Button>
                                    </Link>
                                </div>
                            </CardContent>
                        </Card>
                    ) : (
                        <Card elevated className="mx-auto max-w-[680px]">
                            <CardHeader>
                                <div>
                                    <CardTitle>
                                        {booking.status === 'pending_payment'
                                            ? 'Menunggu Pembayaran Manual'
                                            : booking.status ===
                                                'waiting_verification'
                                              ? 'Menunggu Verifikasi Admin'
                                              : booking.status === 'expired'
                                                ? 'Pesanan Kedaluwarsa'
                                                : 'Pesanan Dibatalkan'}
                                    </CardTitle>
                                    <CardDescription>
                                        Kode Booking: {booking.booking_code}
                                    </CardDescription>
                                </div>
                                <Badge variant={statusBadge.variant}>
                                    {statusBadge.label}
                                </Badge>
                            </CardHeader>

                            <CardContent className="space-y-4">
                                {showtime && (
                                    <div className="rounded-[16px] bg-[#F8F8F9] p-4 text-xs">
                                        <p className="text-sm font-bold text-[#23262D]">
                                            {showtime.movie.title}
                                        </p>
                                        <p className="mt-0.5 text-[#6B7078]">
                                            {showtime.studio.cinema.name} ·{' '}
                                            {showtime.studio.name} ·{' '}
                                            {showtime.formatted_date ??
                                                showtime.show_date}{' '}
                                            {showtime.starts_at_time}
                                        </p>
                                        <p className="mt-1 text-[#6B7078]">
                                            Kursi:{' '}
                                            <strong className="text-[#23262D]">
                                                {seats
                                                    .map((s) => s.seat_code)
                                                    .join(', ')}
                                            </strong>{' '}
                                            · Total{' '}
                                            <strong className="text-[#23262D]">
                                                {formatCurrency(
                                                    booking.total_amount,
                                                )}
                                            </strong>
                                        </p>
                                    </div>
                                )}

                                <p className="text-xs leading-relaxed text-[#6B7078]">
                                    {booking.status === 'pending_payment'
                                        ? 'Silakan selesaikan transfer manual dan unggah bukti pembayaran sebelum waktu hold 15 menit berakhir.'
                                        : booking.status ===
                                            'waiting_verification'
                                          ? 'Bukti pembayaran Anda telah diterima dan sedang berada dalam antrean verifikasi Admin. Kursi Anda tetap terkunci aman.'
                                          : 'Kursi dari pesanan ini telah dilepas kembali agar dapat dipesan ulang.'}
                                </p>

                                <div className="flex flex-wrap items-center gap-3">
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
                                                    : 'Lihat Status & Bukti Bayar'}
                                            </Button>
                                        </Link>
                                    ) : (
                                        <Link href={home.url()}>
                                            <Button variant="primary" size="md">
                                                Pesan Tiket Baru
                                            </Button>
                                        </Link>
                                    )}

                                    <Link href={ticketsIndex.url()}>
                                        <Button variant="secondary" size="md">
                                            Kembali ke Tiket Saya
                                        </Button>
                                    </Link>
                                </div>
                            </CardContent>
                        </Card>
                    )}

                    {/* Print-only footer action */}
                    {eTicket && (
                        <div className="mx-auto flex max-w-[680px] items-center justify-between gap-3 print:hidden">
                            <Link
                                href={bookingShow.url(booking.id)}
                                className="text-xs font-medium text-[#6B7078] hover:text-[#23262D]"
                            >
                                Lihat Rincian Pembayaran &rarr;
                            </Link>
                            <Button
                                type="button"
                                variant="secondary"
                                size="sm"
                                onClick={handlePrint}
                            >
                                Cetak / Simpan PDF
                            </Button>
                        </div>
                    )}
                </div>
            </div>
        </AppShell>
    );
}
