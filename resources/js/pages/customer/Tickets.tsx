import { Head, Link } from '@inertiajs/react';
import { useEffect, useMemo, useState } from 'react';
import { show as bookingShow } from '@/actions/App/Http/Controllers/Customer/BookingController';
import { show as ticketShow } from '@/actions/App/Http/Controllers/Customer/TicketController';
import { AppShell } from '@/components/cinema';
import {
    Badge,
    Button,
    Card,
    CardContent,
    type BadgeVariant,
} from '@/components/ui';
import { formatCurrency } from '@/lib/format';
import { cn } from '@/lib/utils';
import { home } from '@/routes';
import type { Booking, BookingStatus } from '@/types';

interface TicketBookingItem extends Booking {
    showtime?: NonNullable<Booking['showtime']> & {
        ends_at_time?: string;
        formatted_date?: string;
        movie: NonNullable<Booking['showtime']>['movie'] & {
            genres?: string[];
        };
    };
}

interface TicketsPageProps {
    activeTickets: TicketBookingItem[];
    pendingTickets: TicketBookingItem[];
    historyTickets: TicketBookingItem[];
    counts: {
        active: number;
        pending: number;
        history: number;
        total: number;
    };
    serverNow: string;
}

type SectionFilter = 'all' | 'active' | 'pending' | 'history';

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

function computeRemainingSeconds(
    expiresAt: string | null,
    serverOffsetMs: number,
    nowMs: number,
): number {
    if (!expiresAt) {
        return 0;
    }

    const expiresMs = Date.parse(expiresAt);
    if (Number.isNaN(expiresMs)) {
        return 0;
    }

    return Math.max(
        0,
        Math.floor((expiresMs - (nowMs + serverOffsetMs)) / 1000),
    );
}

function formatCountdown(totalSeconds: number): string {
    const minutes = Math.floor(totalSeconds / 60);
    const seconds = totalSeconds % 60;

    return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
}

function formatDateTime(isoString: string | null): string {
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

function MovieMiniPoster({
    posterUrl,
    title,
}: {
    posterUrl: string | null;
    title: string;
}) {
    if (posterUrl) {
        return (
            <img
                src={posterUrl}
                alt={title}
                className="h-24 w-16 shrink-0 rounded-[12px] object-cover shadow-[0_4px_12px_rgba(30,40,60,0.08)]"
            />
        );
    }

    return (
        <div className="flex h-24 w-16 shrink-0 items-center justify-center rounded-[12px] bg-[#EDEEF0] text-xs font-bold text-[#6B7078]">
            {title.slice(0, 2).toUpperCase()}
        </div>
    );
}

export default function Tickets({
    activeTickets,
    pendingTickets,
    historyTickets,
    counts,
    serverNow,
}: TicketsPageProps) {
    const [sectionFilter, setSectionFilter] = useState<SectionFilter>('all');

    const serverOffsetMs = useMemo(() => {
        const parsed = Date.parse(serverNow);

        return Number.isNaN(parsed) ? 0 : parsed - Date.now();
    }, [serverNow]);

    const [nowMs, setNowMs] = useState<number>(() => Date.now());

    const hasPendingPayment = useMemo(
        () => pendingTickets.some((b) => b.status === 'pending_payment'),
        [pendingTickets],
    );

    useEffect(() => {
        if (!hasPendingPayment) {
            return;
        }

        const timer = window.setInterval(() => {
            setNowMs(Date.now());
        }, 1000);

        return () => {
            window.clearInterval(timer);
        };
    }, [hasPendingPayment]);

    const showActive = sectionFilter === 'all' || sectionFilter === 'active';
    const showPending = sectionFilter === 'all' || sectionFilter === 'pending';
    const showHistory = sectionFilter === 'all' || sectionFilter === 'history';

    return (
        <AppShell activeNav="tickets">
            <Head title="Tiket Saya" />

            <div className="flex flex-1 flex-col">
                {/* Header */}
                <header className="flex flex-wrap items-center justify-between gap-4 border-b border-[#EEF0F2] px-6 py-6 sm:px-10">
                    <div>
                        <p className="text-[11px] text-[#8A8F98]">
                            e-ticket &amp; riwayat pemesanan
                        </p>
                        <h1 className="mt-0.5 text-xl leading-7 text-[#23262D]">
                            <span className="font-bold">Tiket</span>{' '}
                            <span className="font-normal text-[#6B7078]">
                                Saya
                            </span>
                        </h1>
                    </div>

                    <Link href={home.url()}>
                        <Button variant="primary" size="sm">
                            Pesan Tiket Baru
                        </Button>
                    </Link>
                </header>

                <div className="flex-1 space-y-7 bg-[#F8F8F9] px-6 py-6 sm:px-10 sm:py-8">
                    {/* Filter Tabs */}
                    <div
                        role="tablist"
                        aria-label="Filter kategori tiket"
                        className="flex flex-wrap items-center gap-2"
                    >
                        {(
                            [
                                ['all', 'Semua', counts.total],
                                ['active', 'Tiket Aktif', counts.active],
                                ['pending', 'Menunggu Proses', counts.pending],
                                ['history', 'Riwayat', counts.history],
                            ] as const
                        ).map(([key, label, count]) => {
                            const isActive = sectionFilter === key;

                            return (
                                <button
                                    key={key}
                                    type="button"
                                    role="tab"
                                    aria-selected={isActive}
                                    onClick={() => setSectionFilter(key)}
                                    className={cn(
                                        'inline-flex cursor-pointer items-center gap-2 rounded-[12px] px-3.5 py-2 text-xs font-semibold transition-all duration-150',
                                        isActive
                                            ? 'bg-[#6DBFE6] text-white shadow-[0_6px_14px_rgba(109,191,230,0.32)]'
                                            : 'bg-white text-[#6B7078] shadow-[0_2px_8px_rgba(30,40,60,0.04)] hover:bg-[#F3F4F6] hover:text-[#23262D]',
                                    )}
                                >
                                    <span>{label}</span>
                                    <span
                                        className={cn(
                                            'inline-flex min-w-5 items-center justify-center rounded-full px-1.5 py-0.5 text-[10px] font-bold',
                                            isActive
                                                ? 'bg-white/25 text-white'
                                                : 'bg-[#F3F4F6] text-[#23262D]',
                                        )}
                                    >
                                        {count}
                                    </span>
                                </button>
                            );
                        })}
                    </div>

                    {counts.total === 0 ? (
                        <Card elevated>
                            <CardContent className="py-12 text-center">
                                <p className="text-base font-bold text-[#23262D]">
                                    Belum ada tiket atau pesanan
                                </p>
                                <p className="mt-1.5 text-xs text-[#8A8F98]">
                                    Pilih film, lokasi bioskop, jadwal tayang,
                                    dan kursi favorit Anda untuk mulai memesan.
                                </p>
                                <div className="mt-5">
                                    <Link href={home.url()}>
                                        <Button variant="primary" size="md">
                                            Jelajahi Film &amp; Pesan Kursi
                                        </Button>
                                    </Link>
                                </div>
                            </CardContent>
                        </Card>
                    ) : (
                        <>
                            {/* 1. Tiket Aktif / E-Ticket (confirmed) */}
                            {showActive && (
                                <section
                                    aria-labelledby="section-active-tickets"
                                    className="space-y-3.5"
                                >
                                    <div className="flex items-center justify-between">
                                        <h2
                                            id="section-active-tickets"
                                            className="text-sm text-[#23262D]"
                                        >
                                            <span className="font-bold">
                                                Tiket Aktif
                                            </span>{' '}
                                            <span className="font-normal text-[#6B7078]">
                                                &amp; E-Ticket
                                            </span>
                                        </h2>
                                        <Badge variant="blue">
                                            {activeTickets.length} aktif
                                        </Badge>
                                    </div>

                                    {activeTickets.length === 0 ? (
                                        <Card>
                                            <CardContent className="py-6 text-center text-xs text-[#8A8F98]">
                                                Belum ada E-Ticket aktif yang
                                                terkonfirmasi.
                                            </CardContent>
                                        </Card>
                                    ) : (
                                        <div className="grid grid-cols-1 gap-4">
                                            {activeTickets.map((ticket) => {
                                                const seatCodes = (
                                                    ticket.seats ?? []
                                                ).map((s) => s.seat_code);
                                                const showtime =
                                                    ticket.showtime;

                                                return (
                                                    <Card
                                                        key={ticket.id}
                                                        elevated
                                                        data-testid={`active-ticket-${ticket.booking_code}`}
                                                        className="overflow-hidden border-[#6DBFE6]/30"
                                                    >
                                                        <CardContent className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                                                            <div className="flex min-w-0 items-start gap-4">
                                                                <MovieMiniPoster
                                                                    posterUrl={
                                                                        showtime
                                                                            ?.movie
                                                                            .poster_url ??
                                                                        null
                                                                    }
                                                                    title={
                                                                        showtime
                                                                            ?.movie
                                                                            .title ??
                                                                        'Film'
                                                                    }
                                                                />

                                                                <div className="min-w-0 space-y-1.5">
                                                                    <div className="flex flex-wrap items-center gap-2">
                                                                        <Badge variant="blue">
                                                                            LUNAS
                                                                            /
                                                                            BUYOUT
                                                                        </Badge>
                                                                        {ticket.eticket_code && (
                                                                            <span className="font-mono text-xs font-bold text-[#1D7FA8]">
                                                                                {
                                                                                    ticket.eticket_code
                                                                                }
                                                                            </span>
                                                                        )}
                                                                    </div>

                                                                    <h3 className="truncate text-base font-bold text-[#23262D]">
                                                                        {showtime
                                                                            ?.movie
                                                                            .title ??
                                                                            ticket.booking_code}
                                                                    </h3>

                                                                    {showtime && (
                                                                        <p className="text-xs text-[#6B7078]">
                                                                            {
                                                                                showtime
                                                                                    .studio
                                                                                    .cinema
                                                                                    .name
                                                                            }{' '}
                                                                            ·{' '}
                                                                            {
                                                                                showtime
                                                                                    .studio
                                                                                    .name
                                                                            }{' '}
                                                                            ·{' '}
                                                                            <strong className="font-semibold text-[#23262D]">
                                                                                {showtime.formatted_date ??
                                                                                    showtime.show_date}{' '}
                                                                                {
                                                                                    showtime.starts_at_time
                                                                                }
                                                                            </strong>
                                                                        </p>
                                                                    )}

                                                                    <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
                                                                        {seatCodes.map(
                                                                            (
                                                                                code,
                                                                            ) => (
                                                                                <span
                                                                                    key={
                                                                                        code
                                                                                    }
                                                                                    className="rounded-[8px] bg-[#6DBFE6]/15 px-2 py-0.5 font-mono text-[11px] font-bold text-[#1D7FA8]"
                                                                                >
                                                                                    {
                                                                                        code
                                                                                    }
                                                                                </span>
                                                                            ),
                                                                        )}
                                                                        <span className="ml-1 text-[11px] text-[#8A8F98]">
                                                                            ·{' '}
                                                                            {
                                                                                ticket.booking_code
                                                                            }
                                                                        </span>
                                                                    </div>
                                                                </div>
                                                            </div>

                                                            <div className="flex items-center justify-between gap-3 border-t border-[#EEF0F2] pt-3 sm:flex-col sm:items-end sm:border-t-0 sm:pt-0">
                                                                <p className="text-sm font-bold text-[#23262D]">
                                                                    {formatCurrency(
                                                                        ticket.total_amount,
                                                                    )}
                                                                </p>
                                                                <Link
                                                                    href={ticketShow.url(
                                                                        ticket.id,
                                                                    )}
                                                                >
                                                                    <Button
                                                                        variant="accent"
                                                                        size="sm"
                                                                    >
                                                                        Lihat
                                                                        E-Ticket
                                                                    </Button>
                                                                </Link>
                                                            </div>
                                                        </CardContent>
                                                    </Card>
                                                );
                                            })}
                                        </div>
                                    )}
                                </section>
                            )}

                            {/* 2. Menunggu Pembayaran / Verifikasi */}
                            {showPending && (
                                <section
                                    aria-labelledby="section-pending-tickets"
                                    className="space-y-3.5"
                                >
                                    <div className="flex items-center justify-between">
                                        <h2
                                            id="section-pending-tickets"
                                            className="text-sm text-[#23262D]"
                                        >
                                            <span className="font-bold">
                                                Menunggu
                                            </span>{' '}
                                            <span className="font-normal text-[#6B7078]">
                                                Pembayaran &amp; Verifikasi
                                            </span>
                                        </h2>
                                        <Badge variant="warning">
                                            {pendingTickets.length} berjalan
                                        </Badge>
                                    </div>

                                    {pendingTickets.length === 0 ? (
                                        <Card>
                                            <CardContent className="py-6 text-center text-xs text-[#8A8F98]">
                                                Tidak ada pesanan yang menunggu
                                                pembayaran atau verifikasi.
                                            </CardContent>
                                        </Card>
                                    ) : (
                                        <div className="space-y-3">
                                            {pendingTickets.map((ticket) => {
                                                const isPendingPay =
                                                    ticket.status ===
                                                    'pending_payment';
                                                const badge =
                                                    STATUS_BADGE_MAP[
                                                        ticket.status
                                                    ];
                                                const seatCodes = (
                                                    ticket.seats ?? []
                                                ).map((s) => s.seat_code);
                                                const remainingSeconds =
                                                    isPendingPay
                                                        ? computeRemainingSeconds(
                                                              ticket.expires_at,
                                                              serverOffsetMs,
                                                              nowMs,
                                                          )
                                                        : 0;
                                                const showtime =
                                                    ticket.showtime;

                                                return (
                                                    <Card
                                                        key={ticket.id}
                                                        data-testid={`pending-ticket-${ticket.booking_code}`}
                                                    >
                                                        <CardContent className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                                                            <div className="flex min-w-0 items-start gap-4">
                                                                <MovieMiniPoster
                                                                    posterUrl={
                                                                        showtime
                                                                            ?.movie
                                                                            .poster_url ??
                                                                        null
                                                                    }
                                                                    title={
                                                                        showtime
                                                                            ?.movie
                                                                            .title ??
                                                                        'Film'
                                                                    }
                                                                />

                                                                <div className="min-w-0 space-y-1.5">
                                                                    <div className="flex flex-wrap items-center gap-2">
                                                                        <Badge
                                                                            variant={
                                                                                badge.variant
                                                                            }
                                                                        >
                                                                            {
                                                                                badge.label
                                                                            }
                                                                        </Badge>
                                                                        <span className="font-mono text-xs font-semibold text-[#6B7078]">
                                                                            {
                                                                                ticket.booking_code
                                                                            }
                                                                        </span>
                                                                        {isPendingPay && (
                                                                            <span className="rounded-[8px] bg-amber-50 px-2 py-0.5 font-mono text-[11px] font-bold text-amber-800">
                                                                                {remainingSeconds >
                                                                                0
                                                                                    ? `Sisa ${formatCountdown(remainingSeconds)}`
                                                                                    : 'Waktu Habis'}
                                                                            </span>
                                                                        )}
                                                                    </div>

                                                                    <h3 className="truncate text-sm font-bold text-[#23262D]">
                                                                        {showtime
                                                                            ?.movie
                                                                            .title ??
                                                                            ticket.booking_code}
                                                                    </h3>

                                                                    {showtime && (
                                                                        <p className="text-xs text-[#6B7078]">
                                                                            {
                                                                                showtime
                                                                                    .studio
                                                                                    .cinema
                                                                                    .name
                                                                            }{' '}
                                                                            ·{' '}
                                                                            {
                                                                                showtime
                                                                                    .studio
                                                                                    .name
                                                                            }{' '}
                                                                            ·{' '}
                                                                            {
                                                                                showtime.show_date
                                                                            }{' '}
                                                                            {
                                                                                showtime.starts_at_time
                                                                            }
                                                                        </p>
                                                                    )}

                                                                    <p className="text-[11px] text-[#8A8F98]">
                                                                        Kursi:{' '}
                                                                        <strong className="font-semibold text-[#23262D]">
                                                                            {seatCodes.join(
                                                                                ', ',
                                                                            )}
                                                                        </strong>
                                                                        {ticket.submitted_at && (
                                                                            <>
                                                                                {' '}
                                                                                ·
                                                                                Diunggah{' '}
                                                                                {formatDateTime(
                                                                                    ticket.submitted_at,
                                                                                )}
                                                                            </>
                                                                        )}
                                                                    </p>
                                                                </div>
                                                            </div>

                                                            <div className="flex items-center justify-between gap-3 border-t border-[#EEF0F2] pt-3 sm:flex-col sm:items-end sm:border-t-0 sm:pt-0">
                                                                <p className="text-sm font-bold text-[#23262D]">
                                                                    {formatCurrency(
                                                                        ticket.total_amount,
                                                                    )}
                                                                </p>
                                                                <div className="flex items-center gap-2">
                                                                    {isPendingPay ? (
                                                                        <Link
                                                                            href={bookingShow.url(
                                                                                ticket.id,
                                                                            )}
                                                                        >
                                                                            <Button
                                                                                variant="primary"
                                                                                size="sm"
                                                                            >
                                                                                Lanjutkan
                                                                                Pembayaran
                                                                            </Button>
                                                                        </Link>
                                                                    ) : (
                                                                        <Link
                                                                            href={ticketShow.url(
                                                                                ticket.id,
                                                                            )}
                                                                        >
                                                                            <Button
                                                                                variant="secondary"
                                                                                size="sm"
                                                                            >
                                                                                Pantau
                                                                                Status
                                                                            </Button>
                                                                        </Link>
                                                                    )}
                                                                </div>
                                                            </div>
                                                        </CardContent>
                                                    </Card>
                                                );
                                            })}
                                        </div>
                                    )}
                                </section>
                            )}

                            {/* 3. Riwayat (rejected, expired, cancelled) */}
                            {showHistory && (
                                <section
                                    aria-labelledby="section-history-tickets"
                                    className="space-y-3.5"
                                >
                                    <div className="flex items-center justify-between">
                                        <h2
                                            id="section-history-tickets"
                                            className="text-sm text-[#23262D]"
                                        >
                                            <span className="font-bold">
                                                Riwayat
                                            </span>{' '}
                                            <span className="font-normal text-[#6B7078]">
                                                Pesanan
                                            </span>
                                        </h2>
                                        <Badge variant="muted">
                                            {historyTickets.length} riwayat
                                        </Badge>
                                    </div>

                                    {historyTickets.length === 0 ? (
                                        <Card>
                                            <CardContent className="py-6 text-center text-xs text-[#8A8F98]">
                                                Belum ada riwayat pesanan yang
                                                ditolak, kedaluwarsa, atau
                                                dibatalkan.
                                            </CardContent>
                                        </Card>
                                    ) : (
                                        <div className="space-y-3">
                                            {historyTickets.map((ticket) => {
                                                const badge =
                                                    STATUS_BADGE_MAP[
                                                        ticket.status
                                                    ];
                                                const seatCodes = (
                                                    ticket.seats ?? []
                                                ).map((s) => s.seat_code);
                                                const showtime =
                                                    ticket.showtime;

                                                return (
                                                    <Card
                                                        key={ticket.id}
                                                        data-testid={`history-ticket-${ticket.booking_code}`}
                                                    >
                                                        <CardContent className="space-y-3">
                                                            <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                                                                <div className="flex min-w-0 items-start gap-4">
                                                                    <MovieMiniPoster
                                                                        posterUrl={
                                                                            showtime
                                                                                ?.movie
                                                                                .poster_url ??
                                                                            null
                                                                        }
                                                                        title={
                                                                            showtime
                                                                                ?.movie
                                                                                .title ??
                                                                            'Film'
                                                                        }
                                                                    />

                                                                    <div className="min-w-0 space-y-1.5">
                                                                        <div className="flex flex-wrap items-center gap-2">
                                                                            <Badge
                                                                                variant={
                                                                                    badge.variant
                                                                                }
                                                                            >
                                                                                {
                                                                                    badge.label
                                                                                }
                                                                            </Badge>
                                                                            <span className="font-mono text-xs text-[#6B7078]">
                                                                                {
                                                                                    ticket.booking_code
                                                                                }
                                                                            </span>
                                                                        </div>

                                                                        <h3 className="truncate text-sm font-bold text-[#23262D]">
                                                                            {showtime
                                                                                ?.movie
                                                                                .title ??
                                                                                ticket.booking_code}
                                                                        </h3>

                                                                        {showtime && (
                                                                            <p className="text-xs text-[#6B7078]">
                                                                                {
                                                                                    showtime
                                                                                        .studio
                                                                                        .cinema
                                                                                        .name
                                                                                }{' '}
                                                                                ·{' '}
                                                                                {
                                                                                    showtime
                                                                                        .studio
                                                                                        .name
                                                                                }{' '}
                                                                                ·{' '}
                                                                                {
                                                                                    showtime.show_date
                                                                                }{' '}
                                                                                {
                                                                                    showtime.starts_at_time
                                                                                }
                                                                            </p>
                                                                        )}

                                                                        <p className="text-[11px] text-[#8A8F98]">
                                                                            Kursi:{' '}
                                                                            {seatCodes.join(
                                                                                ', ',
                                                                            )}{' '}
                                                                            ·{' '}
                                                                            {formatDateTime(
                                                                                ticket.created_at,
                                                                            )}
                                                                        </p>
                                                                    </div>
                                                                </div>

                                                                <div className="flex items-center justify-between gap-3 border-t border-[#EEF0F2] pt-3 sm:flex-col sm:items-end sm:border-t-0 sm:pt-0">
                                                                    <p className="text-sm font-bold text-[#6B7078]">
                                                                        {formatCurrency(
                                                                            ticket.total_amount,
                                                                        )}
                                                                    </p>
                                                                    <Link
                                                                        href={ticketShow.url(
                                                                            ticket.id,
                                                                        )}
                                                                    >
                                                                        <Button
                                                                            variant="outline"
                                                                            size="sm"
                                                                        >
                                                                            Detail
                                                                        </Button>
                                                                    </Link>
                                                                </div>
                                                            </div>

                                                            {ticket.status ===
                                                                'rejected' &&
                                                                ticket.rejection_reason && (
                                                                    <div className="rounded-[12px] border border-[#E8402F]/25 bg-[#FFF5F4] px-3.5 py-2.5 text-xs">
                                                                        <span className="font-semibold text-[#B83225]">
                                                                            Alasan
                                                                            Penolakan:{' '}
                                                                        </span>
                                                                        <span className="text-[#23262D]">
                                                                            {
                                                                                ticket.rejection_reason
                                                                            }
                                                                        </span>
                                                                    </div>
                                                                )}
                                                        </CardContent>
                                                    </Card>
                                                );
                                            })}
                                        </div>
                                    )}
                                </section>
                            )}
                        </>
                    )}
                </div>
            </div>
        </AppShell>
    );
}
