import { Head, Link, usePage } from '@inertiajs/react';
import { index as paymentMethodsIndex } from '@/actions/App/Http/Controllers/Admin/PaymentMethodController';
import { AdminShell } from '@/components/admin/AdminShell';
import {
    Badge,
    Button,
    Card,
    CardContent,
    CardDescription,
    CardHeader,
    CardTitle,
} from '@/components/ui';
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
            subtitle="Pantau antrean verifikasi pembayaran, penjualan kursi BUYOUT hari ini, pendapatan, dan film yang sedang tayang."
            activeNav="dashboard"
            pendingVerificationsCount={metrics.waiting_verification_count}
            actions={
                <>
                    <Link href={paymentMethodsIndex.url()}>
                        <Button variant="outline" size="sm">
                            Kelola Metode Bayar
                        </Button>
                    </Link>
                    <Link href="/admin/verifications">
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

            {/* Ringkasan KPI */}
            <section
                aria-label="Statistik Operasional"
                className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4"
            >
                <Card elevated className="relative overflow-hidden">
                    <CardHeader className="pb-2">
                        <div>
                            <CardDescription>
                                Menunggu Verifikasi
                            </CardDescription>
                            <CardTitle className="mt-1 text-2xl font-bold text-[#23262D]">
                                {metrics.waiting_verification_count}
                            </CardTitle>
                        </div>
                        {hasPendingVerifications ? (
                            <span
                                data-testid="waiting-verification-badge"
                                className="inline-flex items-center rounded-full bg-[#E8402F] px-2.5 py-1 text-[11px] font-bold text-white shadow-[0_6px_14px_rgba(232,64,47,0.32)]"
                            >
                                {metrics.waiting_verification_count} perlu cek
                            </span>
                        ) : (
                            <Badge variant="muted">Antrean bersih</Badge>
                        )}
                    </CardHeader>
                    <CardContent className="flex items-center justify-between pt-2">
                        <p className="text-xs text-[#8A8F98]">
                            Pesanan berstatus waiting_verification
                        </p>
                        <Link
                            href="/admin/verifications"
                            className="text-xs font-semibold text-[#E8402F] hover:underline"
                        >
                            Buka &rarr;
                        </Link>
                    </CardContent>
                </Card>

                <Card>
                    <CardHeader className="pb-2">
                        <div>
                            <CardDescription>
                                Tiket BUYOUT Hari Ini
                            </CardDescription>
                            <CardTitle className="mt-1 text-2xl font-bold text-[#23262D]">
                                {metrics.today_buyout_seats_count}
                            </CardTitle>
                        </div>
                        <Badge variant="blue">BUYOUT</Badge>
                    </CardHeader>
                    <CardContent className="pt-2">
                        <p className="text-xs text-[#8A8F98]">
                            Total kursi lunas terkonfirmasi hari ini
                        </p>
                    </CardContent>
                </Card>

                <Card>
                    <CardHeader className="pb-2">
                        <div>
                            <CardDescription>
                                Pendapatan Terkonfirmasi
                            </CardDescription>
                            <CardTitle className="mt-1 text-2xl font-bold text-[#23262D]">
                                {formatCurrency(
                                    metrics.confirmed_revenue,
                                    currency,
                                )}
                            </CardTitle>
                        </div>
                        <Badge variant="success">
                            {metrics.confirmed_bookings_count} pesanan
                        </Badge>
                    </CardHeader>
                    <CardContent className="pt-2">
                        <p className="text-xs text-[#8A8F98]">
                            Hari ini:{' '}
                            <span className="font-semibold text-[#23262D]">
                                {formatCurrency(
                                    metrics.today_confirmed_revenue,
                                    currency,
                                )}
                            </span>
                        </p>
                    </CardContent>
                </Card>

                <Card>
                    <CardHeader className="pb-2">
                        <div>
                            <CardDescription>
                                Film &amp; Kanal Bayar
                            </CardDescription>
                            <CardTitle className="mt-1 text-2xl font-bold text-[#23262D]">
                                {metrics.active_movies_count} film
                            </CardTitle>
                        </div>
                        <Badge variant="neutral">
                            {metrics.active_payment_methods_count}/
                            {metrics.total_payment_methods_count} metode aktif
                        </Badge>
                    </CardHeader>
                    <CardContent className="flex items-center justify-between pt-2">
                        <p className="text-xs text-[#8A8F98]">
                            Now Playing &amp; metode bayar aktif
                        </p>
                        <Link
                            href={paymentMethodsIndex.url()}
                            className="text-xs font-semibold text-[#1D7FA8] hover:underline"
                        >
                            Atur &rarr;
                        </Link>
                    </CardContent>
                </Card>
            </section>

            {/* Pintasan Cepat + Antrean Verifikasi Terbaru */}
            <div className="grid grid-cols-1 gap-5 xl:grid-cols-3">
                <Card className="xl:col-span-2">
                    <CardHeader>
                        <div>
                            <CardTitle>
                                Film Aktif{' '}
                                <span className="font-normal text-[#6B7078]">
                                    Now Playing
                                </span>
                            </CardTitle>
                            <CardDescription>
                                Daftar film lokal yang siap dijadwalkan dan
                                dipesan pembeli.
                            </CardDescription>
                        </div>
                        <Link href="/admin/movies">
                            <Button variant="secondary" size="sm">
                                Kelola Film
                            </Button>
                        </Link>
                    </CardHeader>

                    <CardContent>
                        {activeMovies.length === 0 ? (
                            <div className="rounded-[16px] border border-dashed border-[#E6E8EB] bg-[#F8F8F9] px-5 py-8 text-center">
                                <p className="text-sm font-semibold text-[#23262D]">
                                    Belum ada film berstatus Now Playing
                                </p>
                                <p className="mt-1 text-xs text-[#8A8F98]">
                                    Tambahkan film lewat KinoCheck API atau
                                    input manual agar tampil di katalog pembeli.
                                </p>
                            </div>
                        ) : (
                            <div className="divide-y divide-[#EEF0F2]">
                                {activeMovies.map((movie) => (
                                    <div
                                        key={movie.id}
                                        className="flex flex-wrap items-center justify-between gap-4 py-3.5 first:pt-0 last:pb-0"
                                    >
                                        <div className="flex min-w-0 items-center gap-3.5">
                                            <div className="flex h-14 w-10 shrink-0 items-center justify-center overflow-hidden rounded-[10px] bg-[#F3F4F6] text-[10px] font-bold text-[#8A8F98]">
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
                                                <p className="truncate text-sm font-bold text-[#23262D]">
                                                    {movie.title}
                                                </p>
                                                <p className="mt-0.5 truncate text-xs text-[#8A8F98]">
                                                    {[
                                                        movie.release_year,
                                                        movie.duration_minutes
                                                            ? `${movie.duration_minutes} min`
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

                                        <div className="flex items-center gap-2">
                                            <Badge variant="blue">
                                                {movie.active_showtimes_count}{' '}
                                                jadwal aktif
                                            </Badge>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        )}
                    </CardContent>
                </Card>

                <div className="space-y-5">
                    <Card>
                        <CardHeader>
                            <div>
                                <CardTitle>
                                    Pintasan{' '}
                                    <span className="font-normal text-[#6B7078]">
                                        Cepat
                                    </span>
                                </CardTitle>
                                <CardDescription>
                                    Akses langsung modul operasional utama.
                                </CardDescription>
                            </div>
                        </CardHeader>
                        <CardContent className="space-y-2.5">
                            <Link
                                href="/admin/verifications"
                                className="flex items-center justify-between rounded-[14px] border border-[#EEF0F2] bg-[#F8F8F9] px-4 py-3 transition-colors hover:border-[#D5D8DD] hover:bg-white"
                            >
                                <div>
                                    <p className="text-xs font-bold text-[#23262D]">
                                        Antrean Verifikasi Pembayaran
                                    </p>
                                    <p className="mt-0.5 text-[11px] text-[#8A8F98]">
                                        Cek bukti transfer FIFO &amp; terbitkan
                                        E-Ticket
                                    </p>
                                </div>
                                {hasPendingVerifications ? (
                                    <span className="inline-flex min-w-6 items-center justify-center rounded-full bg-[#E8402F] px-2 py-0.5 text-[11px] font-bold text-white">
                                        {metrics.waiting_verification_count}
                                    </span>
                                ) : (
                                    <span className="text-xs font-semibold text-[#8A8F98]">
                                        &rarr;
                                    </span>
                                )}
                            </Link>

                            <Link
                                href={paymentMethodsIndex.url()}
                                className="flex items-center justify-between rounded-[14px] border border-[#EEF0F2] bg-[#F8F8F9] px-4 py-3 transition-colors hover:border-[#D5D8DD] hover:bg-white"
                            >
                                <div>
                                    <p className="text-xs font-bold text-[#23262D]">
                                        Metode Pembayaran Manual
                                    </p>
                                    <p className="mt-0.5 text-[11px] text-[#8A8F98]">
                                        Rekening bank, e-wallet, dan QR Code
                                        QRIS
                                    </p>
                                </div>
                                <span className="text-xs font-semibold text-[#1D7FA8]">
                                    {metrics.active_payment_methods_count} aktif
                                </span>
                            </Link>

                            <Link
                                href="/admin/showtimes"
                                className="flex items-center justify-between rounded-[14px] border border-[#EEF0F2] bg-[#F8F8F9] px-4 py-3 transition-colors hover:border-[#D5D8DD] hover:bg-white"
                            >
                                <div>
                                    <p className="text-xs font-bold text-[#23262D]">
                                        Jadwal Tayang &amp; Harga
                                    </p>
                                    <p className="mt-0.5 text-[11px] text-[#8A8F98]">
                                        Atur jam tayang studio dan tarif
                                        Reguler/VIP
                                    </p>
                                </div>
                                <span className="text-xs font-semibold text-[#8A8F98]">
                                    &rarr;
                                </span>
                            </Link>
                        </CardContent>
                    </Card>

                    <Card>
                        <CardHeader>
                            <div>
                                <CardTitle>
                                    Antrean{' '}
                                    <span className="font-normal text-[#6B7078]">
                                        FIFO Terbaru
                                    </span>
                                </CardTitle>
                                <CardDescription>
                                    Pesanan menunggu verifikasi terlama.
                                </CardDescription>
                            </div>
                        </CardHeader>
                        <CardContent>
                            {recentWaitingBookings.length === 0 ? (
                                <p className="rounded-[12px] bg-[#F8F8F9] px-4 py-5 text-center text-xs text-[#8A8F98]">
                                    Tidak ada pesanan menunggu verifikasi saat
                                    ini.
                                </p>
                            ) : (
                                <div className="space-y-2.5">
                                    {recentWaitingBookings.map((booking) => (
                                        <Link
                                            key={booking.id}
                                            href={`/admin/verifications/${booking.id}`}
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
                        </CardContent>
                    </Card>
                </div>
            </div>
        </AdminShell>
    );
}
