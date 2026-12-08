import { Head, Link, usePage } from '@inertiajs/react';
import { index as venuesIndex } from '@/actions/App/Http/Controllers/Admin/CinemaController';
import { index as moviesIndex } from '@/actions/App/Http/Controllers/Admin/MovieController';
import { index as paymentMethodsIndex } from '@/actions/App/Http/Controllers/Admin/PaymentMethodController';
import {
    index as verificationsIndex,
    show as verificationShow,
} from '@/actions/App/Http/Controllers/Admin/PaymentVerificationController';
import { index as showtimesIndex } from '@/actions/App/Http/Controllers/Admin/ShowtimeController';
import { AdminShell } from '@/components/admin/AdminShell';
import { Badge, Button } from '@/components/ui';
import { formatCurrency } from '@/lib/format';
import { cn } from '@/lib/utils';
import type { SharedProps } from '@/types';

interface DashboardMetrics {
    waiting_verification_count: number;
    today_buyout_seats_count: number;
    confirmed_revenue: number;
    today_confirmed_revenue: number;
    confirmed_bookings_count: number;
    active_movies_count: number;
    active_payment_methods_count: number;
    total_payment_methods_count: number;
}

interface DashboardActiveMovie {
    id: number;
    title: string;
    slug: string;
    release_year: number | null;
    duration_minutes: number | null;
    genres: string[];
    poster_url: string | null;
    active_showtimes_count: number;
}

interface RecentWaitingBooking {
    id: number;
    booking_code: string;
    seat_count: number;
    total_amount: number;
    currency: string;
    submitted_at: string | null;
    customer_name: string;
    movie_title: string;
    cinema_name: string;
}

interface DashboardProps {
    metrics: DashboardMetrics;
    activeMovies: DashboardActiveMovie[];
    recentWaitingBookings: RecentWaitingBooking[];
}

export default function Dashboard({
    metrics,
    activeMovies,
    recentWaitingBookings,
}: DashboardProps) {
    const { props } = usePage<SharedProps>();
    const currency = props.currency;
    const hasPendingVerifications = metrics.waiting_verification_count > 0;

    return (
        <AdminShell
            title="Ringkasan Operasional"
            subtitle="Pantau antrean verifikasi FIFO, penjualan kursi BUYOUT hari ini, pendapatan, dan film yang sedang tayang."
            activeNav="dashboard"
            fullHeight
            maxWidth="wide"
            pendingVerificationsCount={metrics.waiting_verification_count}
            actions={
                <>
                    <Link
                        href={paymentMethodsIndex.url()}
                        className="rounded-[10px] focus-ring"
                    >
                        <Button variant="outline" size="sm">
                            Kelola Metode Bayar
                        </Button>
                    </Link>
                    <Link
                        href={verificationsIndex.url()}
                        className="rounded-[10px] focus-ring"
                    >
                        <Button variant="primary" size="sm">
                            <span>Antrean Verifikasi</span>
                            {hasPendingVerifications && (
                                <span
                                    data-testid="waiting-verification-header-badge"
                                    className="inline-flex min-w-5 items-center justify-center rounded-full bg-[var(--text-on-accent)] px-1.5 py-0.5 font-mono text-[10px] font-bold text-[var(--accent-primary)] tabular-nums"
                                >
                                    {metrics.waiting_verification_count}
                                </span>
                            )}
                        </Button>
                    </Link>
                </>
            }
        >
            <Head title="Dashboard Admin" />

            {/* Ringkasan KPI (1 baris di layar lebar, adaptif di tablet & HP) */}
            <section
                aria-label="Statistik Operasional"
                className="grid shrink-0 grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4"
            >
                {/* KPI 1: Antrean Verifikasi FIFO */}
                <div
                    className={cn(
                        'relative flex flex-col justify-between rounded-[20px] border bg-[var(--bg-surface)] p-4 shadow-[var(--shadow-card)] transition-colors',
                        hasPendingVerifications
                            ? 'border-[var(--status-danger-border)]'
                            : 'border-[var(--border-subtle)]',
                    )}
                >
                    <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                            <p className="text-[11px] font-medium text-[var(--text-muted)]">
                                Menunggu Verifikasi
                            </p>
                            <p className="mt-1.5 font-display text-2xl leading-none font-bold text-[var(--text-primary)] tabular-nums sm:text-[26px]">
                                {metrics.waiting_verification_count}
                            </p>
                        </div>
                        {hasPendingVerifications ? (
                            <span
                                data-testid="waiting-verification-badge"
                                className="inline-flex shrink-0 items-center rounded-full bg-[var(--accent-primary)] px-2.5 py-1 font-mono text-[10px] font-bold text-[var(--text-on-accent)] tabular-nums shadow-[var(--shadow-primary-glow)]"
                            >
                                {metrics.waiting_verification_count} perlu cek
                            </span>
                        ) : (
                            <Badge variant="success" className="shrink-0">
                                Bersih
                            </Badge>
                        )}
                    </div>
                    <div className="mt-3 flex items-center justify-between gap-2 border-t border-[var(--border-subtle)] pt-2.5 text-[11px]">
                        <span className="truncate text-[var(--text-muted)]">
                            Antrean FIFO aktif
                        </span>
                        <Link
                            href={verificationsIndex.url()}
                            className="shrink-0 rounded-[6px] font-semibold text-[var(--accent-primary-ink)] focus-ring hover:underline"
                        >
                            Buka &rarr;
                        </Link>
                    </div>
                </div>

                {/* KPI 2: Tiket BUYOUT Hari Ini */}
                <div className="flex flex-col justify-between rounded-[20px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 shadow-[var(--shadow-card)]">
                    <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                            <p className="text-[11px] font-medium text-[var(--text-muted)]">
                                Tiket BUYOUT Hari Ini
                            </p>
                            <p className="mt-1.5 font-display text-2xl leading-none font-bold text-[var(--text-primary)] tabular-nums sm:text-[26px]">
                                {metrics.today_buyout_seats_count}
                            </p>
                        </div>
                        <Badge variant="info" className="shrink-0">
                            BUYOUT
                        </Badge>
                    </div>
                    <p className="mt-3 truncate border-t border-[var(--border-subtle)] pt-2.5 text-[11px] text-[var(--text-muted)]">
                        Kursi lunas terkonfirmasi hari ini
                    </p>
                </div>

                {/* KPI 3: Pendapatan Terkonfirmasi */}
                <div className="flex flex-col justify-between rounded-[20px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 shadow-[var(--shadow-card)]">
                    <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                            <p className="text-[11px] font-medium text-[var(--text-muted)]">
                                Pendapatan Terkonfirmasi
                            </p>
                            <p className="mt-1.5 truncate font-display text-xl leading-none font-bold text-[var(--text-primary)] tabular-nums sm:text-[22px]">
                                {formatCurrency(
                                    metrics.confirmed_revenue,
                                    currency,
                                )}
                            </p>
                        </div>
                        <Badge
                            variant="success"
                            className="shrink-0 font-mono tabular-nums"
                        >
                            {metrics.confirmed_bookings_count} pesanan
                        </Badge>
                    </div>
                    <p className="mt-3 truncate border-t border-[var(--border-subtle)] pt-2.5 text-[11px] text-[var(--text-muted)]">
                        Hari ini:{' '}
                        <strong className="font-mono font-semibold text-[var(--text-primary)] tabular-nums">
                            {formatCurrency(
                                metrics.today_confirmed_revenue,
                                currency,
                            )}
                        </strong>
                    </p>
                </div>

                {/* KPI 4: Film & Kanal Bayar */}
                <div className="flex flex-col justify-between rounded-[20px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 shadow-[var(--shadow-card)]">
                    <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                            <p className="text-[11px] font-medium text-[var(--text-muted)]">
                                Film &amp; Kanal Bayar
                            </p>
                            <p className="mt-1.5 font-display text-2xl leading-none font-bold text-[var(--text-primary)] tabular-nums sm:text-[26px]">
                                {metrics.active_movies_count} film
                            </p>
                        </div>
                        <Badge
                            variant="neutral"
                            className="shrink-0 font-mono tabular-nums"
                        >
                            {metrics.active_payment_methods_count}/
                            {metrics.total_payment_methods_count} kanal
                        </Badge>
                    </div>
                    <div className="mt-3 flex items-center justify-between gap-2 border-t border-[var(--border-subtle)] pt-2.5 text-[11px]">
                        <span className="truncate text-[var(--text-muted)]">
                            Now Playing &amp; metode aktif
                        </span>
                        <Link
                            href={paymentMethodsIndex.url()}
                            className="shrink-0 rounded-[6px] font-semibold text-[var(--accent-secondary-ink)] focus-ring hover:underline"
                        >
                            Atur &rarr;
                        </Link>
                    </div>
                </div>
            </section>

            {/* Area Utama 2 Kolom Pas Viewport */}
            <div className="grid min-h-0 flex-1 grid-cols-1 gap-4 xl:grid-cols-12">
                {/* Kiri: Film Aktif Now Playing */}
                <section
                    aria-label="Film Aktif Now Playing"
                    className="flex min-h-0 flex-col overflow-hidden rounded-[20px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] shadow-[var(--shadow-card)] xl:col-span-7"
                >
                    <div className="flex shrink-0 items-center justify-between gap-3 border-b border-[var(--border-subtle)] bg-[var(--bg-surface)] px-5 py-3.5">
                        <div className="min-w-0">
                            <h2 className="font-display text-sm font-bold text-[var(--text-primary)]">
                                Film Aktif{' '}
                                <span className="font-medium text-[var(--text-muted)]">
                                    Now Playing
                                </span>
                            </h2>
                            <p className="text-[11px] text-[var(--text-muted)]">
                                Daftar film lokal yang siap dijadwalkan dan
                                dipesan pembeli.
                            </p>
                        </div>
                        <Link
                            href={moviesIndex.url()}
                            className="shrink-0 rounded-[10px] focus-ring"
                        >
                            <Button variant="secondary" size="sm">
                                Kelola Film
                            </Button>
                        </Link>
                    </div>

                    <div className="scrollbar-thin min-h-0 flex-1 overflow-y-auto px-5 py-3">
                        {activeMovies.length === 0 ? (
                            <div className="flex h-full min-h-[180px] flex-col items-center justify-center rounded-[16px] border border-dashed border-[var(--border-control)] bg-[var(--bg-elevated)] px-5 py-6 text-center">
                                <p className="font-display text-xs font-bold text-[var(--text-primary)]">
                                    Belum ada film berstatus Now Playing
                                </p>
                                <p className="mt-1 max-w-xs text-[11px] leading-relaxed text-[var(--text-muted)]">
                                    Tambahkan film lewat KinoCheck API atau
                                    input manual agar tampil di katalog pembeli.
                                </p>
                                <Link
                                    href={moviesIndex.url()}
                                    className="mt-3 rounded-[10px] focus-ring"
                                >
                                    <Button variant="outline" size="sm">
                                        Buka Manajemen Film
                                    </Button>
                                </Link>
                            </div>
                        ) : (
                            <div className="divide-y divide-[var(--border-subtle)]">
                                {activeMovies.map((movie) => (
                                    <div
                                        key={movie.id}
                                        className="flex items-center justify-between gap-3 rounded-[12px] px-2 py-2.5 transition-colors first:pt-1 last:pb-1 hover:bg-[var(--bg-elevated)]"
                                    >
                                        <div className="flex min-w-0 items-center gap-3">
                                            <div className="flex h-12 w-8.5 shrink-0 items-center justify-center overflow-hidden rounded-[8px] border border-[var(--border-subtle)] bg-[var(--bg-subtle)] font-display text-[10px] font-bold text-[var(--text-muted)]">
                                                {movie.poster_url ? (
                                                    <img
                                                        src={movie.poster_url}
                                                        alt={movie.title}
                                                        className="h-full w-full object-cover"
                                                    />
                                                ) : (
                                                    movie.title
                                                        .slice(0, 2)
                                                        .toUpperCase()
                                                )}
                                            </div>
                                            <div className="min-w-0">
                                                <p className="truncate text-xs font-semibold text-[var(--text-primary)]">
                                                    {movie.title}
                                                </p>
                                                <p className="mt-0.5 truncate text-[11px] text-[var(--text-muted)]">
                                                    {[
                                                        movie.release_year,
                                                        movie.duration_minutes
                                                            ? `${movie.duration_minutes} mnt`
                                                            : null,
                                                        movie.genres
                                                            .slice(0, 3)
                                                            .join(', '),
                                                    ]
                                                        .filter(Boolean)
                                                        .join(' · ')}
                                                </p>
                                            </div>
                                        </div>

                                        <Badge
                                            variant="info"
                                            className="shrink-0 font-mono tabular-nums"
                                        >
                                            {movie.active_showtimes_count}{' '}
                                            jadwal
                                        </Badge>
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>
                </section>

                {/* Kanan: Pintasan Cepat 2x2 + Antrean FIFO Terbaru */}
                <div className="flex min-h-0 flex-col gap-3.5 xl:col-span-5">
                    <section
                        aria-label="Pintasan Aksi Cepat"
                        className="shrink-0 rounded-[20px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 shadow-[var(--shadow-card)]"
                    >
                        <div className="mb-3 flex items-center justify-between gap-2">
                            <h2 className="font-display text-sm font-bold text-[var(--text-primary)]">
                                Pintasan{' '}
                                <span className="font-medium text-[var(--text-muted)]">
                                    Cepat
                                </span>
                            </h2>
                            <span className="text-[11px] text-[var(--text-muted)]">
                                Modul operasional
                            </span>
                        </div>

                        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                            <Link
                                href={verificationsIndex.url()}
                                className="group flex flex-col justify-between rounded-[14px] border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-3 focus-ring transition-colors hover:border-[var(--border-control)] hover:bg-[var(--bg-subtle)]"
                            >
                                <div className="flex items-center justify-between gap-2">
                                    <span className="text-xs font-semibold text-[var(--text-primary)]">
                                        Verifikasi FIFO
                                    </span>
                                    {hasPendingVerifications ? (
                                        <span className="inline-flex min-w-5 items-center justify-center rounded-full bg-[var(--accent-primary)] px-1.5 py-0.5 font-mono text-[10px] font-bold text-[var(--text-on-accent)] tabular-nums">
                                            {metrics.waiting_verification_count}
                                        </span>
                                    ) : (
                                        <span className="text-xs text-[var(--text-muted)] transition-transform group-hover:translate-x-0.5">
                                            &rarr;
                                        </span>
                                    )}
                                </div>
                                <p className="mt-1 truncate text-[11px] text-[var(--text-muted)]">
                                    Cek bukti bayar
                                </p>
                            </Link>

                            <Link
                                href={showtimesIndex.url()}
                                className="group flex flex-col justify-between rounded-[14px] border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-3 focus-ring transition-colors hover:border-[var(--border-control)] hover:bg-[var(--bg-subtle)]"
                            >
                                <div className="flex items-center justify-between gap-2">
                                    <span className="text-xs font-semibold text-[var(--text-primary)]">
                                        Jadwal Tayang
                                    </span>
                                    <span className="text-xs text-[var(--text-muted)] transition-transform group-hover:translate-x-0.5">
                                        &rarr;
                                    </span>
                                </div>
                                <p className="mt-1 truncate text-[11px] text-[var(--text-muted)]">
                                    Jam &amp; tarif kursi
                                </p>
                            </Link>

                            <Link
                                href={venuesIndex.url()}
                                className="group flex flex-col justify-between rounded-[14px] border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-3 focus-ring transition-colors hover:border-[var(--border-control)] hover:bg-[var(--bg-subtle)]"
                            >
                                <div className="flex items-center justify-between gap-2">
                                    <span className="text-xs font-semibold text-[var(--text-primary)]">
                                        Lokasi &amp; Studio
                                    </span>
                                    <span className="text-xs text-[var(--text-muted)] transition-transform group-hover:translate-x-0.5">
                                        &rarr;
                                    </span>
                                </div>
                                <p className="mt-1 truncate text-[11px] text-[var(--text-muted)]">
                                    Cabang &amp; R1–R7 VIP
                                </p>
                            </Link>

                            <Link
                                href={paymentMethodsIndex.url()}
                                className="group flex flex-col justify-between rounded-[14px] border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-3 focus-ring transition-colors hover:border-[var(--border-control)] hover:bg-[var(--bg-subtle)]"
                            >
                                <div className="flex items-center justify-between gap-2">
                                    <span className="text-xs font-semibold text-[var(--text-primary)]">
                                        Metode Bayar
                                    </span>
                                    <span className="font-mono text-[11px] font-semibold text-[var(--accent-secondary-ink)] tabular-nums">
                                        {metrics.active_payment_methods_count}{' '}
                                        aktif
                                    </span>
                                </div>
                                <p className="mt-1 truncate text-[11px] text-[var(--text-muted)]">
                                    Bank, E-Wallet, QRIS
                                </p>
                            </Link>
                        </div>
                    </section>

                    <section
                        aria-label="Antrean FIFO Terbaru"
                        className="flex min-h-0 flex-1 flex-col overflow-hidden rounded-[20px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] shadow-[var(--shadow-card)]"
                    >
                        <div className="flex shrink-0 items-center justify-between gap-2 border-b border-[var(--border-subtle)] bg-[var(--bg-surface)] px-4 py-3">
                            <div className="min-w-0">
                                <h2 className="font-display text-sm font-bold text-[var(--text-primary)]">
                                    Antrean{' '}
                                    <span className="font-medium text-[var(--text-muted)]">
                                        FIFO Terbaru
                                    </span>
                                </h2>
                                <p className="text-[11px] text-[var(--text-muted)]">
                                    Pesanan menunggu verifikasi terlama.
                                </p>
                            </div>
                            <Link
                                href={verificationsIndex.url()}
                                className="shrink-0 rounded-[6px] text-[11px] font-semibold text-[var(--accent-primary-ink)] focus-ring hover:underline"
                            >
                                Semua &rarr;
                            </Link>
                        </div>

                        <div className="scrollbar-thin min-h-0 flex-1 overflow-y-auto p-3.5">
                            {recentWaitingBookings.length === 0 ? (
                                <div className="flex h-full min-h-[112px] items-center justify-center rounded-[14px] border border-dashed border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-4 py-4 text-center text-xs text-[var(--text-muted)]">
                                    Tidak ada pesanan menunggu verifikasi saat
                                    ini.
                                </div>
                            ) : (
                                <div className="space-y-2">
                                    {recentWaitingBookings.map((booking) => (
                                        <Link
                                            key={booking.id}
                                            href={verificationShow.url(
                                                booking.id,
                                            )}
                                            className="flex items-center justify-between gap-3 rounded-[14px] border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3.5 py-2.5 focus-ring transition-colors hover:border-[var(--border-control)] hover:bg-[var(--bg-subtle)]"
                                        >
                                            <div className="min-w-0">
                                                <p className="truncate text-xs text-[var(--text-primary)]">
                                                    <span className="font-mono font-semibold tabular-nums">
                                                        {booking.booking_code}
                                                    </span>{' '}
                                                    <span className="text-[var(--text-secondary)]">
                                                        &middot;{' '}
                                                        {booking.customer_name}
                                                    </span>
                                                </p>
                                                <p className="mt-0.5 truncate text-[11px] text-[var(--text-muted)]">
                                                    {booking.movie_title} (
                                                    {booking.seat_count} kursi)
                                                </p>
                                            </div>
                                            <span className="shrink-0 font-mono text-xs font-bold text-[var(--text-primary)] tabular-nums">
                                                {formatCurrency(
                                                    booking.total_amount,
                                                    currency,
                                                )}
                                            </span>
                                        </Link>
                                    ))}
                                </div>
                            )}
                        </div>
                    </section>
                </div>
            </div>
        </AdminShell>
    );
}
