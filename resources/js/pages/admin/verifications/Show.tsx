import { Head, Link, router, useForm, usePage } from '@inertiajs/react';
import { useState, type FormEvent } from 'react';
import {
    approve as approveVerification,
    index as verificationsIndex,
    reject as rejectVerification,
} from '@/actions/App/Http/Controllers/Admin/PaymentVerificationController';
import { AdminShell } from '@/components/admin/AdminShell';
import {
    Badge,
    Button,
    Card,
    CardContent,
    CardDescription,
    CardHeader,
    CardTitle,
    Modal,
    Textarea,
    type BadgeVariant,
} from '@/components/ui';
import { formatCurrency } from '@/lib/format';
import { cn } from '@/lib/utils';
import type {
    Booking,
    BookingStatus,
    SeatLockStatus,
    SharedProps,
} from '@/types';

interface VerificationShowBooking extends Booking {
    user: {
        id: number;
        name: string;
        email: string;
        phone: string | null;
    };
    verifier?: {
        id: number;
        name: string;
        email: string;
    } | null;
    showtime?: NonNullable<Booking['showtime']> & {
        ends_at_time?: string;
        formatted_date?: string;
        movie: NonNullable<Booking['showtime']>['movie'] & {
            genres?: string[];
        };
    };
}

interface VerificationShowProps {
    booking: VerificationShowBooking;
    queuePosition: number | null;
    pendingVerificationsCount: number;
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
    confirmed: { label: 'Terkonfirmasi · BUYOUT', variant: 'success' },
    rejected: { label: 'Ditolak Admin', variant: 'red' },
    expired: { label: 'Kedaluwarsa', variant: 'muted' },
    cancelled: { label: 'Dibatalkan', variant: 'muted' },
};

const SEAT_LOCK_BADGE_MAP: Record<
    SeatLockStatus,
    { label: string; variant: BadgeVariant }
> = {
    reserved: { label: 'RESERVED', variant: 'neutral' },
    buyout: { label: 'BUYOUT', variant: 'blue' },
    released: { label: 'RELEASED', variant: 'muted' },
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

function formatBytes(bytes: number): string {
    if (bytes < 1024) {
        return `${bytes} B`;
    }
    if (bytes < 1024 * 1024) {
        return `${(bytes / 1024).toFixed(1)} KB`;
    }

    return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export default function VerificationShow({
    booking,
    queuePosition,
    pendingVerificationsCount,
}: VerificationShowProps) {
    const { props } = usePage<SharedProps>();
    const pageErrors = (props.errors ?? {}) as Record<string, string>;

    const [zoomLevel, setZoomLevel] = useState(1);
    const [fullscreenOpen, setFullscreenOpen] = useState(false);
    const [approveModalOpen, setApproveModalOpen] = useState(false);
    const [approving, setApproving] = useState(false);

    const rejectForm = useForm<{ rejection_reason: string }>({
        rejection_reason: '',
    });

    const isWaiting = booking.status === 'waiting_verification';
    const statusBadge = STATUS_BADGE_MAP[booking.status];
    const payment = booking.latest_payment ?? null;
    const proofUrl = payment?.proof_url ?? null;
    const isPdf = payment?.proof_mime === 'application/pdf';
    const seats = booking.seats ?? [];
    const showtime = booking.showtime;

    const handleApprove = () => {
        setApproving(true);

        router.post(
            approveVerification.url(booking.id),
            {},
            {
                preserveScroll: true,
                onFinish: () => {
                    setApproving(false);
                    setApproveModalOpen(false);
                },
            },
        );
    };

    const handleRejectSubmit = (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();

        rejectForm.post(rejectVerification.url(booking.id), {
            preserveScroll: true,
        });
    };

    return (
        <AdminShell
            title={`Verifikasi ${booking.booking_code}`}
            subtitle="Periksa kesesuaian nominal, metode transfer, dan bukti pembayaran sebelum menyetujui atau menolak."
            activeNav="verifications"
            pendingVerificationsCount={pendingVerificationsCount}
            actions={
                <Link href={verificationsIndex.url()}>
                    <Button variant="outline" size="sm">
                        &larr; Kembali ke Antrean
                    </Button>
                </Link>
            }
        >
            <Head title={`Verifikasi ${booking.booking_code} — Admin`} />

            {pageErrors.booking && (
                <div
                    role="alert"
                    className="rounded-[14px] border border-[#E8402F]/25 bg-[#FFF5F4] px-4 py-3 text-xs font-medium text-[#B83225]"
                >
                    {pageErrors.booking}
                </div>
            )}

            {/* Status Strip */}
            <Card>
                <CardContent className="flex flex-wrap items-center justify-between gap-4">
                    <div className="flex flex-wrap items-center gap-2.5">
                        <span className="font-mono text-base font-bold text-[#23262D]">
                            {booking.booking_code}
                        </span>
                        <Badge variant={statusBadge.variant}>
                            {statusBadge.label}
                        </Badge>
                        {queuePosition !== null && isWaiting && (
                            <Badge variant="red">
                                Antrean FIFO #{queuePosition}
                            </Badge>
                        )}
                        {booking.eticket_code && (
                            <Badge variant="blue">
                                E-Ticket: {booking.eticket_code}
                            </Badge>
                        )}
                    </div>

                    <div className="flex flex-wrap items-center gap-4 text-xs text-[#6B7078]">
                        <span>
                            Dibuat:{' '}
                            <strong className="font-semibold text-[#23262D]">
                                {formatDateTime(booking.created_at)}
                            </strong>
                        </span>
                        {booking.submitted_at && (
                            <span>
                                Diunggah:{' '}
                                <strong className="font-semibold text-[#23262D]">
                                    {formatDateTime(booking.submitted_at)}
                                </strong>
                            </span>
                        )}
                    </div>
                </CardContent>
            </Card>

            <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
                {/* Left Column: Proof Preview & Verification Decision */}
                <div className="space-y-6 xl:col-span-7">
                    <Card elevated>
                        <CardHeader className="flex-wrap gap-3">
                            <div>
                                <CardTitle>
                                    Pratinjau Bukti Pembayaran
                                </CardTitle>
                                <CardDescription>
                                    Berkas disajikan dari private storage lewat
                                    route terotorisasi.
                                </CardDescription>
                            </div>
                            {proofUrl && (
                                <div className="flex flex-wrap items-center gap-1.5">
                                    {!isPdf && (
                                        <>
                                            <Button
                                                type="button"
                                                variant="outline"
                                                size="sm"
                                                disabled={zoomLevel <= 1}
                                                onClick={() =>
                                                    setZoomLevel((z) =>
                                                        Math.max(1, z - 0.5),
                                                    )
                                                }
                                            >
                                                -
                                            </Button>
                                            <span className="min-w-11 text-center text-xs font-semibold text-[#23262D]">
                                                {Math.round(zoomLevel * 100)}%
                                            </span>
                                            <Button
                                                type="button"
                                                variant="outline"
                                                size="sm"
                                                disabled={zoomLevel >= 3}
                                                onClick={() =>
                                                    setZoomLevel((z) =>
                                                        Math.min(3, z + 0.5),
                                                    )
                                                }
                                            >
                                                +
                                            </Button>
                                            <Button
                                                type="button"
                                                variant="secondary"
                                                size="sm"
                                                onClick={() =>
                                                    setFullscreenOpen(true)
                                                }
                                            >
                                                Perbesar
                                            </Button>
                                        </>
                                    )}
                                    <a
                                        href={proofUrl}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        className="inline-flex h-9 items-center rounded-[10px] border border-[#E6E8EB] bg-white px-3 text-xs font-medium text-[#23262D] hover:bg-[#F3F4F6]"
                                    >
                                        Buka Tab Baru
                                    </a>
                                </div>
                            )}
                        </CardHeader>

                        <CardContent className="space-y-4">
                            {payment && (
                                <div className="grid grid-cols-1 gap-3 rounded-[16px] bg-[#F8F8F9] p-4 text-xs sm:grid-cols-2">
                                    <div>
                                        <p className="text-[#8A8F98]">
                                            Metode Pembayaran
                                        </p>
                                        <p className="mt-0.5 font-bold text-[#23262D]">
                                            {
                                                payment.payment_method_snapshot
                                                    .name
                                            }
                                        </p>
                                        {payment.payment_method_snapshot
                                            .account_number && (
                                            <p className="font-mono text-[11px] text-[#6B7078]">
                                                {
                                                    payment
                                                        .payment_method_snapshot
                                                        .account_number
                                                }
                                            </p>
                                        )}
                                    </div>

                                    <div>
                                        <p className="text-[#8A8F98]">
                                            Nominal &amp; Berkas
                                        </p>
                                        <p className="mt-0.5 font-bold text-[#23262D]">
                                            {formatCurrency(payment.amount)}
                                        </p>
                                        <p className="text-[11px] text-[#6B7078]">
                                            {payment.proof_mime} ·{' '}
                                            {formatBytes(payment.proof_size)}
                                        </p>
                                    </div>

                                    {payment.sender_name && (
                                        <div>
                                            <p className="text-[#8A8F98]">
                                                Nama Pengirim
                                            </p>
                                            <p className="mt-0.5 font-semibold text-[#23262D]">
                                                {payment.sender_name}
                                            </p>
                                        </div>
                                    )}

                                    {payment.customer_note && (
                                        <div className="sm:col-span-2">
                                            <p className="text-[#8A8F98]">
                                                Catatan Pembeli
                                            </p>
                                            <p className="mt-0.5 text-[#23262D]">
                                                {payment.customer_note}
                                            </p>
                                        </div>
                                    )}
                                </div>
                            )}

                            {proofUrl ? (
                                isPdf ? (
                                    <div className="overflow-hidden rounded-[16px] border border-[#EEF0F2] bg-[#F8F8F9]">
                                        <iframe
                                            src={proofUrl}
                                            title={`Pratinjau PDF ${booking.booking_code}`}
                                            className="h-[440px] w-full bg-white"
                                        />
                                    </div>
                                ) : (
                                    <div className="max-h-[460px] overflow-auto rounded-[16px] border border-[#EEF0F2] bg-[#F8F8F9] p-3">
                                        <div className="flex min-h-[240px] items-center justify-center">
                                            <img
                                                src={proofUrl}
                                                alt={`Bukti transfer ${booking.booking_code}`}
                                                onClick={() =>
                                                    setFullscreenOpen(true)
                                                }
                                                style={{
                                                    transform: `scale(${zoomLevel})`,
                                                    transformOrigin:
                                                        'center center',
                                                }}
                                                className="max-h-[420px] cursor-zoom-in rounded-[12px] object-contain transition-transform duration-150"
                                            />
                                        </div>
                                    </div>
                                )
                            ) : (
                                <div className="rounded-[16px] border border-dashed border-[#D5D8DD] bg-[#F8F8F9] px-5 py-10 text-center">
                                    <p className="text-xs font-semibold text-[#23262D]">
                                        Belum ada bukti pembayaran yang diunggah
                                    </p>
                                    <p className="mt-1 text-[11px] text-[#8A8F98]">
                                        Pesanan ini belum memiliki lampiran
                                        pembayaran.
                                    </p>
                                </div>
                            )}
                        </CardContent>
                    </Card>

                    {/* Decision / Audit Box */}
                    {isWaiting ? (
                        <Card>
                            <CardHeader>
                                <div>
                                    <CardTitle>Keputusan Verifikasi</CardTitle>
                                    <CardDescription>
                                        Menyetujui akan menerbitkan E-Ticket
                                        &amp; mengunci kursi menjadi BUYOUT.
                                        Menolak wajib mengisi alasan dan
                                        langsung melepas kursi.
                                    </CardDescription>
                                </div>
                            </CardHeader>

                            <CardContent className="space-y-5">
                                <div className="flex flex-wrap items-center justify-between gap-3 rounded-[16px] border border-emerald-200/80 bg-emerald-50/70 p-4">
                                    <div>
                                        <p className="text-xs font-bold text-emerald-900">
                                            Bukti Pembayaran Valid
                                        </p>
                                        <p className="mt-0.5 text-[11px] text-emerald-700">
                                            Ubah status menjadi confirmed, kursi
                                            BUYOUT, dan terbitkan kode ETK.
                                        </p>
                                    </div>
                                    <Button
                                        type="button"
                                        variant="primary"
                                        size="md"
                                        isLoading={approving}
                                        onClick={() =>
                                            setApproveModalOpen(true)
                                        }
                                    >
                                        Setujui Pembayaran
                                    </Button>
                                </div>

                                <form
                                    onSubmit={handleRejectSubmit}
                                    className="space-y-3.5 rounded-[16px] border border-[#EEF0F2] bg-[#F8F8F9] p-4"
                                >
                                    <Textarea
                                        name="rejection_reason"
                                        label="Tolak Pembayaran (Alasan Wajib)"
                                        placeholder="Tuliskan alasan penolakan minimal 5 karakter, misalnya: Nominal tidak sesuai atau bukti transfer tidak valid."
                                        value={rejectForm.data.rejection_reason}
                                        onChange={(e) =>
                                            rejectForm.setData(
                                                'rejection_reason',
                                                e.target.value,
                                            )
                                        }
                                        error={
                                            rejectForm.errors.rejection_reason
                                        }
                                        hint="Minimal 5 karakter. Kursi akan otomatis dilepas menjadi AVAILABLE."
                                        required
                                    />

                                    <div className="flex items-center justify-end">
                                        <Button
                                            type="submit"
                                            variant="outline"
                                            size="md"
                                            isLoading={rejectForm.processing}
                                            className="border-[#E8402F]/35 text-[#C42D1E] hover:border-[#E8402F] hover:bg-[#FFF5F4]"
                                        >
                                            Tolak &amp; Lepas Kursi
                                        </Button>
                                    </div>
                                </form>
                            </CardContent>
                        </Card>
                    ) : (
                        <Card>
                            <CardHeader>
                                <div>
                                    <CardTitle>Riwayat Keputusan</CardTitle>
                                    <CardDescription>
                                        Status terminal pesanan tidak dapat
                                        diubah kembali.
                                    </CardDescription>
                                </div>
                            </CardHeader>

                            <CardContent className="space-y-3 text-xs">
                                {booking.status === 'confirmed' && (
                                    <div className="rounded-[16px] border border-emerald-200 bg-emerald-50 p-4">
                                        <p className="text-[11px] font-medium text-emerald-700">
                                            E-Ticket Terbit
                                        </p>
                                        <p className="mt-0.5 font-mono text-lg font-bold text-emerald-900">
                                            {booking.eticket_code}
                                        </p>
                                    </div>
                                )}

                                {booking.status === 'rejected' &&
                                    booking.rejection_reason && (
                                        <div className="rounded-[16px] border border-[#E8402F]/25 bg-[#FFF5F4] p-4">
                                            <p className="text-[11px] font-semibold text-[#B83225]">
                                                Alasan Penolakan
                                            </p>
                                            <p className="mt-1 leading-relaxed text-[#23262D]">
                                                {booking.rejection_reason}
                                            </p>
                                        </div>
                                    )}

                                {booking.verifier && (
                                    <div className="flex items-center justify-between rounded-[12px] bg-[#F8F8F9] px-4 py-3">
                                        <span className="text-[#8A8F98]">
                                            Diverifikasi oleh
                                        </span>
                                        <span className="font-semibold text-[#23262D]">
                                            {booking.verifier.name} ·{' '}
                                            {formatDateTime(
                                                booking.verified_at,
                                            )}
                                        </span>
                                    </div>
                                )}
                            </CardContent>
                        </Card>
                    )}
                </div>

                {/* Right Column: Customer, Showtime & Seats */}
                <div className="space-y-6 xl:col-span-5">
                    <Card>
                        <CardHeader>
                            <div>
                                <CardTitle>Data Pembeli &amp; Jadwal</CardTitle>
                                <CardDescription>
                                    Rincian pemilik tiket dan kursi yang
                                    dipesan.
                                </CardDescription>
                            </div>
                        </CardHeader>

                        <CardContent className="space-y-4">
                            <div className="rounded-[16px] bg-[#F8F8F9] p-4 text-xs">
                                <p className="text-[10px] font-semibold tracking-wider text-[#8A8F98] uppercase">
                                    Pembeli
                                </p>
                                <p className="mt-1 text-sm font-bold text-[#23262D]">
                                    {booking.user.name}
                                </p>
                                <p className="text-[#6B7078]">
                                    {booking.user.email}
                                </p>
                                {booking.user.phone && (
                                    <p className="mt-0.5 text-[#6B7078]">
                                        {booking.user.phone}
                                    </p>
                                )}
                            </div>

                            {showtime && (
                                <div className="flex gap-3.5 rounded-[16px] bg-[#F8F8F9] p-4">
                                    {showtime.movie.poster_url ? (
                                        <img
                                            src={showtime.movie.poster_url}
                                            alt={showtime.movie.title}
                                            className="h-22 w-15 shrink-0 rounded-[10px] object-cover"
                                        />
                                    ) : (
                                        <div className="flex h-22 w-15 shrink-0 items-center justify-center rounded-[10px] bg-[#E8E9EC] text-xs font-bold text-[#6B7078]">
                                            M
                                        </div>
                                    )}

                                    <div className="min-w-0 space-y-1">
                                        <p className="truncate text-sm font-bold text-[#23262D]">
                                            {showtime.movie.title}
                                        </p>
                                        <p className="text-xs text-[#6B7078]">
                                            {showtime.studio.cinema.name} ·{' '}
                                            {showtime.studio.name}
                                        </p>
                                        <p className="text-xs font-semibold text-[#23262D]">
                                            {showtime.formatted_date ??
                                                showtime.show_date}
                                        </p>
                                        <p className="text-xs text-[#6B7078]">
                                            Jam {showtime.starts_at_time}
                                            {showtime.ends_at_time
                                                ? ` – ${showtime.ends_at_time}`
                                                : ''}
                                        </p>
                                    </div>
                                </div>
                            )}

                            <div className="space-y-2">
                                <p className="text-xs font-semibold text-[#23262D]">
                                    Daftar Kursi ({seats.length})
                                </p>
                                <div className="divide-y divide-[#EEF0F2] rounded-[16px] border border-[#EEF0F2] bg-white">
                                    {seats.map((seat) => {
                                        const lockBadge =
                                            SEAT_LOCK_BADGE_MAP[
                                                seat.lock_status
                                            ];

                                        return (
                                            <div
                                                key={seat.id}
                                                className="flex items-center justify-between px-3.5 py-2.5 text-xs"
                                            >
                                                <div className="flex items-center gap-2">
                                                    <span className="font-mono font-bold text-[#23262D]">
                                                        {seat.seat_code}
                                                    </span>
                                                    <Badge
                                                        variant={
                                                            seat.seat_type ===
                                                            'vip'
                                                                ? 'red'
                                                                : 'neutral'
                                                        }
                                                    >
                                                        {seat.seat_type ===
                                                        'vip'
                                                            ? 'VIP'
                                                            : 'Regular'}
                                                    </Badge>
                                                    <Badge
                                                        variant={
                                                            lockBadge.variant
                                                        }
                                                    >
                                                        {lockBadge.label}
                                                    </Badge>
                                                </div>
                                                <span className="font-semibold text-[#23262D]">
                                                    {formatCurrency(
                                                        seat.unit_price,
                                                    )}
                                                </span>
                                            </div>
                                        );
                                    })}
                                </div>
                            </div>

                            <div className="flex items-center justify-between rounded-[16px] bg-[#23262D] px-4 py-3.5 text-white">
                                <span className="text-xs font-medium text-white/80">
                                    Total Tagihan
                                </span>
                                <span className="text-base font-bold">
                                    {formatCurrency(booking.total_amount)}
                                </span>
                            </div>
                        </CardContent>
                    </Card>
                </div>
            </div>

            {/* Fullscreen Zoom Modal */}
            <Modal
                open={fullscreenOpen}
                onClose={() => setFullscreenOpen(false)}
                title={`Pratinjau Bukti — ${booking.booking_code}`}
                size="xl"
                footer={
                    <div className="flex w-full items-center justify-between">
                        <div className="flex items-center gap-1.5">
                            <Button
                                type="button"
                                variant="outline"
                                size="sm"
                                disabled={zoomLevel <= 1}
                                onClick={() =>
                                    setZoomLevel((z) => Math.max(1, z - 0.5))
                                }
                            >
                                -
                            </Button>
                            <span className="min-w-12 text-center text-xs font-semibold text-[#23262D]">
                                {Math.round(zoomLevel * 100)}%
                            </span>
                            <Button
                                type="button"
                                variant="outline"
                                size="sm"
                                disabled={zoomLevel >= 3}
                                onClick={() =>
                                    setZoomLevel((z) => Math.min(3, z + 0.5))
                                }
                            >
                                +
                            </Button>
                            <Button
                                type="button"
                                variant="ghost"
                                size="sm"
                                onClick={() => setZoomLevel(1)}
                            >
                                Reset
                            </Button>
                        </div>
                        <Button
                            type="button"
                            variant="secondary"
                            size="sm"
                            onClick={() => setFullscreenOpen(false)}
                        >
                            Tutup
                        </Button>
                    </div>
                }
            >
                {proofUrl && !isPdf && (
                    <div className="max-h-[70vh] overflow-auto rounded-[16px] bg-[#F8F8F9] p-4">
                        <div className="flex min-h-[340px] items-center justify-center">
                            <img
                                src={proofUrl}
                                alt={`Bukti pembayaran ${booking.booking_code}`}
                                style={{
                                    transform: `scale(${zoomLevel})`,
                                    transformOrigin: 'center center',
                                }}
                                className={cn(
                                    'max-h-[65vh] rounded-[12px] object-contain transition-transform duration-150',
                                )}
                            />
                        </div>
                    </div>
                )}
            </Modal>

            {/* Approve Confirmation Modal */}
            <Modal
                open={approveModalOpen}
                onClose={() => {
                    if (!approving) {
                        setApproveModalOpen(false);
                    }
                }}
                title="Konfirmasi Persetujuan"
                description={`Setujui pembayaran ${booking.booking_code} dan terbitkan E-Ticket?`}
                size="sm"
                footer={
                    <>
                        <Button
                            type="button"
                            variant="secondary"
                            size="sm"
                            disabled={approving}
                            onClick={() => setApproveModalOpen(false)}
                        >
                            Batal
                        </Button>
                        <Button
                            type="button"
                            variant="primary"
                            size="sm"
                            isLoading={approving}
                            onClick={handleApprove}
                        >
                            Ya, Setujui Sekarang
                        </Button>
                    </>
                }
            >
                <p className="text-xs leading-relaxed text-[#6B7078]">
                    Kursi{' '}
                    <strong className="text-[#23262D]">
                        {seats.map((s) => s.seat_code).join(', ')}
                    </strong>{' '}
                    akan dikunci permanen sebagai{' '}
                    <strong className="text-[#1D7FA8]">BUYOUT</strong> dan
                    E-Ticket akan langsung tersedia di menu Tickets pembeli.
                </p>
            </Modal>
        </AdminShell>
    );
}
