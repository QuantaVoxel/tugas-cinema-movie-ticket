import { Head, Link, usePage } from '@inertiajs/react';
import { useEffect, useMemo, useState } from 'react';
import { AppShell } from '@/components/cinema';
import { computeRemainingSeconds } from '@/components/customer/payment';
import {
    TicketBoardingCard,
    type TicketBookingItem,
} from '@/components/customer/tickets';
import {
    Badge,
    Button,
    Card,
    CardContent,
    Tabs,
    type TabItem,
} from '@/components/ui';
import { home } from '@/routes';
import type { SharedProps } from '@/types';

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

export default function Tickets({
    activeTickets,
    pendingTickets,
    historyTickets,
    counts,
    serverNow,
}: TicketsPageProps) {
    const { props } = usePage<SharedProps>();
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

    const filterTabs: TabItem<SectionFilter>[] = useMemo(
        () => [
            { value: 'all', label: 'Semua', count: counts.total },
            {
                value: 'active',
                label: 'Aktif / E-Ticket',
                count: counts.active,
                badgeVariant: 'blue',
            },
            {
                value: 'pending',
                label: 'Menunggu Bayar / Verifikasi',
                count: counts.pending,
            },
            {
                value: 'history',
                label: 'Riwayat / Ditolak',
                count: counts.history,
            },
        ],
        [counts],
    );

    const showActive = sectionFilter === 'all' || sectionFilter === 'active';
    const showPending = sectionFilter === 'all' || sectionFilter === 'pending';
    const showHistory = sectionFilter === 'all' || sectionFilter === 'history';

    return (
        <AppShell
            activeNav="tickets"
            size="wide"
            viewportFit
            mainClassName="lg:overflow-hidden"
        >
            <Head title="Tiket Saya" />

            <div className="flex min-h-0 flex-1 flex-col">
                {/* Compact Header */}
                <header className="flex shrink-0 flex-wrap items-center justify-between gap-3 border-b border-[#EEF0F2] bg-white px-5 py-3.5 sm:px-7">
                    <div>
                        <p className="text-[11px] text-[#8A8F98]">
                            e-ticket &amp; riwayat pemesanan
                        </p>
                        <h1 className="text-lg leading-6 text-[#23262D]">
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

                {/* Pinned Filter Tabs Bar */}
                <div className="shrink-0 border-b border-[#EEF0F2] bg-white px-5 py-2.5 sm:px-7">
                    <Tabs
                        items={filterTabs}
                        value={sectionFilter}
                        onChange={setSectionFilter}
                        variant="segmented"
                        size="sm"
                        ariaLabel="Filter status tiket"
                    />
                </div>

                {/* Scrollable Ticket List Region */}
                <div className="scrollbar-thin min-h-0 flex-1 space-y-5 overflow-y-auto bg-[#F8F8F9] p-4 sm:p-6">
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
                            {/* 1. Aktif / E-Ticket */}
                            {showActive && (
                                <section
                                    aria-labelledby="section-active-tickets"
                                    className="space-y-3"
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
                                        <div className="space-y-3">
                                            {activeTickets.map((ticket) => (
                                                <TicketBoardingCard
                                                    key={ticket.id}
                                                    ticket={ticket}
                                                    section="active"
                                                    currency={props.currency}
                                                />
                                            ))}
                                        </div>
                                    )}
                                </section>
                            )}

                            {/* 2. Menunggu Bayar / Verifikasi */}
                            {showPending && (
                                <section
                                    aria-labelledby="section-pending-tickets"
                                    className="space-y-3"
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
                                            {pendingTickets.map((ticket) => (
                                                <TicketBoardingCard
                                                    key={ticket.id}
                                                    ticket={ticket}
                                                    section="pending"
                                                    currency={props.currency}
                                                    remainingSeconds={
                                                        ticket.status ===
                                                        'pending_payment'
                                                            ? computeRemainingSeconds(
                                                                  ticket.expires_at,
                                                                  serverOffsetMs,
                                                                  nowMs,
                                                              )
                                                            : 0
                                                    }
                                                />
                                            ))}
                                        </div>
                                    )}
                                </section>
                            )}

                            {/* 3. Riwayat / Ditolak */}
                            {showHistory && (
                                <section
                                    aria-labelledby="section-history-tickets"
                                    className="space-y-3"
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
                                                &amp; Ditolak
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
                                            {historyTickets.map((ticket) => (
                                                <TicketBoardingCard
                                                    key={ticket.id}
                                                    ticket={ticket}
                                                    section="history"
                                                    currency={props.currency}
                                                />
                                            ))}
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
