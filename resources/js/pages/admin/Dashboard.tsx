import { Head, Link, usePage } from '@inertiajs/react';
import { index as moviesIndex } from '@/actions/App/Http/Controllers/Admin/MovieController';
import { index as paymentMethodsIndex } from '@/actions/App/Http/Controllers/Admin/PaymentMethodController';
import {
    index as verificationsIndex,
    show as verificationShow,
} from '@/actions/App/Http/Controllers/Admin/PaymentVerificationController';
import { index as showtimesIndex } from '@/actions/App/Http/Controllers/Admin/ShowtimeController';
import { index as venuesIndex } from '@/actions/App/Http/Controllers/Admin/CinemaController';
import { AdminShell } from '@/components/admin/AdminShell';
import { Badge, Button } from '@/components/ui';
import { formatCurrency } from '@/lib/format';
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
                    <Link href={paymentMethodsIndex.url()}>
                        <Button variant="outline" size="sm">
                            Kelola Metode Bayar
                        </Button>
                    </Link>
                    <Link href={verificationsIndex.url()}>
                        <Button variant="primary" size="sm">
                            <span>Antrean Verifikasi</span>
                            {hasPendingVerifications && (
                                <span
                                    data-testid="waiting-verification-header-badge"
                                    className="inline-flex min-w-5 items-center justify-center rounded-full bg-white px-1.5 py-0.5 text-[10px] font-bold text-[#E8402F]"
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

            {/* Ringkasan KPI Kompak (1 baris di desktop) */}
            <section
                aria-label="Statistik Operasional"
                className="grid shrink-0 grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4"
            >
                <div className="flex flex-col justify-between rounded-[18px] border border-[#EEF0F2] bg-white p-4 shadow-[0_6px_18px_rgba(30,40,60,0.05)]">
                    <div className="flex items-start justify-between gap-2">
                        <div>
                            <p className="text-[11px] font-medium text-[#8A8F98]">
                                Menunggu Verifikasi
                            </p>
                            <p className="mt-1 text-2xl leading-none font-bold text-[#23262D]">
                                {metrics.waiting_verification_count}
                            </p>
                        </div>
                        {hasPendingVerifications ? (
                            <span
                                data-testid="waiting-verification-badge"
                                className="inline-flex items-center rounded-full bg-[#E8402F] px-2.5 py-1 text-[10px] font-bold text-white shadow-[0_6px_14px_rgba(232,64,47,0.3)]"
                            >
                                {metrics.waiting_verification_count} perlu cek
                            </span>
                        ) : (
                            <Badge variant="muted">Bersih</Badge>
                        )}
                    </div>
                    <div className="mt-2.5 flex items-center justify-between gap-2 text-[11px]">
                        <span className="truncate text-[#8A8F98]">
                            Antrean FIFO aktif
                        </span>
                        <Link
                            href={verificationsIndex.url()}
                            className="shrink-0 font-semibold text-[#E8402F] hover:underline"
                        >
                            Buka &rarr;
                        </Link>
                    </div>
                </div>

                <div className="flex flex-col justify-between rounded-[18px] border border-[#EEF0F2] bg-white p-4 shadow-[0_4px_14px_rgba(30,40,60,0.04)]">
                    <div className="flex items-start justify-between gap-2">
                        <div>
                            <p className="text-[11px] font-medium text-[#8A8F98]">
                                Tiket BUYOUT Hari Ini
                            </p>
                            <p className="mt-1 text-2xl leading-none font-bold text-[#23262D]">
                                {metrics.today_buyout_seats_count}
                            </p>
                        </div>
                        <Badge variant="blue">BUYOUT</Badge>
                    </div>
                    <p className="mt-2.5 truncate text-[11px] text-[#8A8F98]">
                        Kursi lunas terkonfirmasi hari ini
                    </p>
                </div>

                <div className="flex flex-col justify-between rounded-[18px] border border-[#EEF0F2] bg-white p-4 shadow-[0_4px_14px_rgba(30,40,60,0.04)]">
                    <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                            <p className="text-[11px] font-medium text-[#8A8F98]">
                                Pendapatan Terkonfirmasi
                            </p>
                            <p className="mt-1 truncate text-xl leading-none font-bold text-[#23262D]">
                                {formatCurrency(
                                    metrics.confirmed_revenue,
                                    currency,
                                )}
                            </p>
                        </div>
                        <Badge variant="success" className="shrink-0">
                            {metrics.confirmed_bookings_count} pesanan
                        </Badge>
                    </div>
                    <p className="mt-2.5 truncate text-[11px] text-[#8A8F98]">
                        Hari ini:{' '}
                        <strong className="text-[#23262D]">
                            {formatCurrency(
                                metrics.today_confirmed_revenue,
                                currency,
                            )}
                        </strong>
                    </p>
                </div>

                <div className="flex flex-col justify-between rounded-[18px] border border-[#EEF0F2] bg-white p-4 shadow-[0_4px_14px_rgba(30,40,60,0.04)]">
                    <div className="flex items-start justify-between gap-2">
                        <div>
                            <p className="text-[11px] font-medium text-[#8A8F98]">
                                Film &amp; Kanal Bayar
                            </p>
                            <p className="mt-1 text-2xl leading-none font-bold text-[#23262D]">
                                {metrics.active_movies_count} film
                            </p>
                        </div>
                        <Badge variant="neutral">
                            {metrics.active_payment_methods_count}/
                            {metrics.total_payment_methods_count} kanal
                        </Badge>
                    </div>
                    <div className="mt-2.5 flex items-center justify-between gap-2 text-[11px]">
                        <span className="truncate text-[#8A8F98]">
                            Now Playing &amp; metode aktif
                        </span>
                        <Link
                            href={paymentMethodsIndex.url()}
                            className="shrink-0 font-semibold text-[#1D7FA8] hover:underline"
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
                    className="flex min-h-0 flex-col overflow-hidden rounded-[20px] border border-[#EEF0F2] bg-white shadow-[0_4px_16px_rgba(30,40,60,0.04)] xl:col-span-7"
                >
                    <div className="flex shrink-0 items-center justify-between gap-3 border-b border-[#EEF0F2] px-5 py-3.5">
                        <div className="min-w-0">
                            <h2 className="text-sm font-bold text-[#23262D]">
                                Film Aktif{' '}
                                <span className="font-normal text-[#6B7078]">
                                    Now Playing
                                </span>
                            </h2>
                            <p className="text-[11px] text-[#8A8F98]">
                                Daftar film lokal yang siap dijadwalkan dan
                                dipesan pembeli.
                            </p>
                        </div>
                        <Link href={moviesIndex.url()} className="shrink-0">
                            <Button variant="secondary" size="sm">
                                Kelola Film
                            </Button>
                        </Link>
                    </div>

                    <div className="scrollbar-thin min-h-0 flex-1 overflow-y-auto px-5 py-3">
                        {activeMovies.length === 0 ? (
                            <div className="flex h-full min-h-[180px] flex-col items-center justify-center rounded-[14px] border border-dashed border-[#E6E8EB] bg-[#F8F8F9] px-5 py-6 text-center">
                                <p className="text-xs font-bold text-[#23262D]">
                                    Belum ada film berstatus Now Playing
                                </p>
                                <p className="mt-1 max-w-xs text-[11px] text-[#8A8F98]">
                                    Tambahkan film lewat KinoCheck API atau
                                    input manual agar tampil di katalog pembeli.
                                </p>
                            </div>
                        ) : (
                            <div className="divide-y divide-[#EEF0F2]">
                                {activeMovies.map((movie) => (
                                    <div
                                        key={movie.id}
                                        className="flex items-center justify-between gap-3 py-2.5 first:pt-0 last:pb-0"
                                    >
                                        <div className="flex min-w-0 items-center gap-3">
                                            <div className="flex h-11 w-8 shrink-0 items-center justify-center overflow-hidden rounded-[8px] bg-[#F3F4F6] text-[10px] font-bold text-[#8A8F98]">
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
                                                <p className="truncate text-xs font-bold text-[#23262D]">
                                                    {movie.title}
                                                </p>
                                                <p className="mt-0.5 truncate text-[11px] text-[#8A8F98]">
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
                                            variant="blue"
                                            className="shrink-0"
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
                        className="shrink-0 rounded-[20px] border border-[#EEF0F2] bg-white p-4 shadow-[0_4px_16px_rgba(30,40,60,0.04)]"
                    >
                        <div className="mb-3 flex items-center justify-between">
                            <h2 className="text-sm font-bold text-[#23262D]">
                                Pintasan{' '}
                                <span className="font-normal text-[#6B7078]">
                                    Cepat
                                </span>
                            </h2>
                            <span className="text-[11px] text-[#8A8F98]">
                                Modul operasional
                            </span>
                        </div>

                        <div className="grid grid-cols-2 gap-2.5">
                            <Link
                                href={verificationsIndex.url()}
                                className="flex flex-col justify-between rounded-[14px] border border-[#EEF0F2] bg-[#F8F8F9] p-3 transition-colors hover:border-[#D5D8DD] hover:bg-white"
                            >
                                <div className="flex items-center justify-between gap-2">
                                    <span className="text-xs font-bold text-[#23262D]">
                                        Verifikasi FIFO
                                    </span>
                                    {hasPendingVerifications ? (
                                        <span className="inline-flex min-w-5 items-center justify-center rounded-full bg-[#E8402F] px-1.5 py-0.5 text-[10px] font-bold text-white">
                                            {metrics.waiting_verification_count}
                                        </span>
                                    ) : (
                                        <span className="text-xs text-[#8A8F98]">
                                            &rarr;
                                        </span>
                                    )}
                                </div>
                                <p className="mt-1 truncate text-[11px] text-[#8A8F98]">
                                    Cek bukti bayar
                                </p>
                            </Link>

                            <Link
                                href={showtimesIndex.url()}
                                className="flex flex-col justify-between rounded-[14px] border border-[#EEF0F2] bg-[#F8F8F9] p-3 transition-colors hover:border-[#D5D8DD] hover:bg-white"
                            >
                                <div className="flex items-center justify-between gap-2">
                                    <span className="text-xs font-bold text-[#23262D]">
                                        Jadwal Tayang
                                    </span>
                                    <span className="text-xs text-[#8A8F98]">
                                        &rarr;
                                    </span>
                                </div>
                                <p className="mt-1 truncate text-[11px] text-[#8A8F98]">
                                    Jam &amp; tarif kursi
                                </p>
                            </Link>

                            <Link
                                href={venuesIndex.url()}
                                className="flex flex-col justify-between rounded-[14px] border border-[#EEF0F2] bg-[#F8F8F9] p-3 transition-colors hover:border-[#D5D8DD] hover:bg-white"
                            >
                                <div className="flex items-center justify-between gap-2">
                                    <span className="text-xs font-bold text-[#23262D]">
                                        Lokasi &amp; Studio
                                    </span>
                                    <span className="text-xs text-[#8A8F98]">
                                        &rarr;
                                    </span>
                                </div>
                                <p className="mt-1 truncate text-[11px] text-[#8A8F98]">
                                    Cabang &amp; R1–R7 VIP
                                </p>
                            </Link>

                            <Link
                                href={paymentMethodsIndex.url()}
                                className="flex flex-col justify-between rounded-[14px] border border-[#EEF0F2] bg-[#F8F8F9] p-3 transition-colors hover:border-[#D5D8DD] hover:bg-white"
                            >
                                <div className="flex items-center justify-between gap-2">
                                    <span className="text-xs font-bold text-[#23262D]">
                                        Metode Bayar
                                    </span>
                                    <span className="text-[11px] font-semibold text-[#1D7FA8]">
                                        {metrics.active_payment_methods_count}{' '}
                                        aktif
                                    </span>
                                </div>
                                <p className="mt-1 truncate text-[11px] text-[#8A8F98]">
                                    Bank, E-Wallet, QRIS
                                </p>
                            </Link>
                        </div>
                    </section>

                    <section
                        aria-label="Antrean FIFO Terbaru"
                        className="flex min-h-0 flex-1 flex-col overflow-hidden rounded-[20px] border border-[#EEF0F2] bg-white shadow-[0_4px_16px_rgba(30,40,60,0.04)]"
                    >
                        <div className="flex shrink-0 items-center justify-between gap-2 border-b border-[#EEF0F2] px-4 py-3">
                            <div>
                                <h2 className="text-sm font-bold text-[#23262D]">
                                    Antrean{' '}
                                    <span className="font-normal text-[#6B7078]">
                                        FIFO Terbaru
                                    </span>
                                </h2>
                                <p className="text-[11px] text-[#8A8F98]">
                                    Pesanan menunggu verifikasi terlama.
                                </p>
                            </div>
                            <Link
                                href={verificationsIndex.url()}
                                className="text-[11px] font-semibold text-[#E8402F] hover:underline"
                            >
                                Semua &rarr;
                            </Link>
                        </div>

                        <div className="scrollbar-thin min-h-0 flex-1 overflow-y-auto p-3.5">
                            {recentWaitingBookings.length === 0 ? (
                                <div className="flex h-full min-h-[100px] items-center justify-center rounded-[12px] bg-[#F8F8F9] px-4 py-4 text-center text-xs text-[#8A8F98]">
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
                                            className="flex items-center justify-between gap-3 rounded-[12px] bg-[#F8F8F9] px-3.5 py-2.5 transition-colors hover:bg-[#F3F4F6]"
                                        >
                                            <div className="min-w-0">
                                                <p className="truncate text-xs font-bold text-[#23262D]">
                                                    {booking.booking_code}{' '}
                                                    <span className="font-normal text-[#6B7078]">
                                                        &middot;{' '}
                                                        {booking.customer_name}
                                                    </span>
                                                </p>
                                                <p className="truncate text-[11px] text-[#8A8F98]">
                                                    {booking.movie_title} (
                                                    {booking.seat_count} kursi)
                                                </p>
                                            </div>
                                            <span className="shrink-0 text-xs font-bold text-[#23262D]">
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
