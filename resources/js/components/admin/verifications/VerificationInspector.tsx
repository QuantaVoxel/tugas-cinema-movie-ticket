import { Badge, Button } from '@/components/ui';
import { cn } from '@/lib/utils';
import {
    SEAT_LOCK_BADGE_MAP,
    formatBookingCurrency,
    formatBytes,
    formatDateTime,
    formatWaitDuration,
    type VerificationBookingItem,
} from './types';

export interface VerificationInspectorProps {
    booking: VerificationBookingItem | null;
    queuePosition: number | null;
    onOpenLightbox: (booking: VerificationBookingItem) => void;
}

export function VerificationInspector({
    booking,
    queuePosition,
    onOpenLightbox,
}: VerificationInspectorProps) {
    if (!booking) {
        return (
            <div className="flex h-full min-h-[280px] flex-col items-center justify-center p-6 text-center">
                <p className="text-sm font-bold text-[#23262D]">
                    Pilih pesanan dari daftar antrean
                </p>
                <p className="mt-1 max-w-xs text-xs text-[#8A8F98]">
                    Klik salah satu baris di panel kiri untuk meninjau bukti
                    transfer, rincian kursi, dan mengambil keputusan.
                </p>
            </div>
        );
    }

    const payment = booking.latest_payment ?? null;
    const proofUrl = payment?.proof_url ?? null;
    const isPdf = payment?.proof_mime === 'application/pdf';
    const seats = booking.seats ?? [];
    const showtime = booking.showtime;
    const amountMatches =
        payment !== null && payment.amount === booking.total_amount;

    return (
        <div className="space-y-3.5 p-4 sm:p-5">
            {/* Top grid: Proof thumbnail + Payment Verification Summary */}
            <div className="grid grid-cols-1 gap-3.5 xl:grid-cols-12">
                {/* Proof Preview Card */}
                <div className="xl:col-span-6">
                    <div className="flex h-full flex-col rounded-[16px] border border-[#EEF0F2] bg-[#F8F8F9] p-2.5">
                        <div className="mb-2 flex items-center justify-between gap-2 px-1">
                            <span className="text-[11px] font-semibold text-[#23262D]">
                                Bukti Pembayaran
                            </span>
                            {proofUrl && (
                                <div className="flex items-center gap-1.5">
                                    <Button
                                        type="button"
                                        variant="outline"
                                        size="sm"
                                        onClick={() => onOpenLightbox(booking)}
                                        className="h-7 rounded-[8px] px-2.5 text-[11px]"
                                    >
                                        Zoom
                                    </Button>
                                    <a
                                        href={proofUrl}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        className="inline-flex h-7 items-center rounded-[8px] border border-[#E6E8EB] bg-white px-2.5 text-[11px] font-medium text-[#23262D] focus-ring-blue hover:bg-[#F3F4F6]"
                                    >
                                        Tab Baru
                                    </a>
                                </div>
                            )}
                        </div>

                        {proofUrl ? (
                            isPdf ? (
                                <div className="relative flex-1 overflow-hidden rounded-[12px] border border-[#EEF0F2] bg-white">
                                    <iframe
                                        src={proofUrl}
                                        title={`Pratinjau PDF ${booking.booking_code}`}
                                        className="h-[196px] w-full bg-white"
                                    />
                                </div>
                            ) : (
                                <button
                                    type="button"
                                    onClick={() => onOpenLightbox(booking)}
                                    aria-label={`Perbesar bukti pembayaran ${booking.booking_code}`}
                                    className="group relative flex h-[196px] w-full cursor-zoom-in items-center justify-center overflow-hidden rounded-[12px] border border-[#EEF0F2] bg-white p-2 focus-ring-blue"
                                >
                                    <img
                                        src={proofUrl}
                                        alt={`Bukti transfer ${booking.booking_code}`}
                                        className="max-h-full max-w-full rounded-[8px] object-contain transition-transform duration-150 group-hover:scale-[1.02]"
                                    />
                                    <span className="pointer-events-none absolute right-2 bottom-2 rounded-[8px] bg-[#23262D]/80 px-2 py-1 text-[10px] font-semibold text-white opacity-90 backdrop-blur-[2px] transition-opacity group-hover:opacity-100">
                                        Klik untuk perbesar
                                    </span>
                                </button>
                            )
                        ) : (
                            <div className="flex h-[196px] flex-col items-center justify-center rounded-[12px] border border-dashed border-[#D5D8DD] bg-white px-4 text-center">
                                <p className="text-xs font-semibold text-[#23262D]">
                                    Belum ada bukti bayar
                                </p>
                                <p className="mt-0.5 text-[11px] text-[#8A8F98]">
                                    Pembeli belum mengunggah lampiran transfer.
                                </p>
                            </div>
                        )}

                        {payment && (
                            <div className="mt-2 flex items-center justify-between px-1 text-[11px] text-[#8A8F98]">
                                <span className="truncate">
                                    {payment.proof_mime} ·{' '}
                                    {formatBytes(payment.proof_size)}
                                </span>
                                <span className="shrink-0">
                                    {formatWaitDuration(payment.uploaded_at)}
                                </span>
                            </div>
                        )}
                    </div>
                </div>

                {/* Payment Metadata & Amount Match */}
                <div className="xl:col-span-6">
                    <div className="flex h-full flex-col justify-between gap-2.5 rounded-[16px] border border-[#EEF0F2] bg-white p-3.5">
                        <div className="flex items-start justify-between gap-2 border-b border-[#EEF0F2] pb-2.5">
                            <div>
                                <p className="text-[11px] text-[#8A8F98]">
                                    Total Tagihan
                                </p>
                                <p className="text-lg leading-tight font-bold text-[#23262D]">
                                    {formatBookingCurrency(
                                        booking.total_amount,
                                        booking.currency,
                                    )}
                                </p>
                            </div>
                            {payment && (
                                <Badge
                                    variant={amountMatches ? 'success' : 'red'}
                                >
                                    {amountMatches
                                        ? 'Nominal Cocok'
                                        : 'Nominal Berbeda'}
                                </Badge>
                            )}
                        </div>

                        {payment ? (
                            <dl className="grid grid-cols-2 gap-x-3 gap-y-2 text-xs">
                                <div>
                                    <dt className="text-[11px] text-[#8A8F98]">
                                        Nominal Bukti
                                    </dt>
                                    <dd className="font-bold text-[#23262D]">
                                        {formatBookingCurrency(
                                            payment.amount,
                                            booking.currency,
                                        )}
                                    </dd>
                                </div>
                                <div>
                                    <dt className="text-[11px] text-[#8A8F98]">
                                        Metode Bayar
                                    </dt>
                                    <dd className="truncate font-semibold text-[#23262D]">
                                        {payment.payment_method_snapshot.name}
                                    </dd>
                                </div>
                                <div>
                                    <dt className="text-[11px] text-[#8A8F98]">
                                        Nama Pengirim
                                    </dt>
                                    <dd className="truncate font-semibold text-[#23262D]">
                                        {payment.sender_name || '-'}
                                    </dd>
                                </div>
                                <div>
                                    <dt className="text-[11px] text-[#8A8F98]">
                                        Waktu Unggah
                                    </dt>
                                    <dd className="truncate font-medium text-[#23262D]">
                                        {formatDateTime(
                                            booking.submitted_at ??
                                                payment.uploaded_at,
                                        )}
                                    </dd>
                                </div>
                                {payment.customer_note && (
                                    <div className="col-span-2 rounded-[10px] bg-[#F8F8F9] px-2.5 py-1.5">
                                        <dt className="text-[10px] font-medium text-[#8A8F98]">
                                            Catatan Pembeli
                                        </dt>
                                        <dd className="mt-0.5 text-[11px] text-[#23262D]">
                                            {payment.customer_note}
                                        </dd>
                                    </div>
                                )}
                            </dl>
                        ) : (
                            <div className="rounded-[12px] bg-[#F8F8F9] p-3 text-xs text-[#6B7078]">
                                Pembayaran belum disubmit. Batas hold kursi:{' '}
                                <strong className="text-[#23262D]">
                                    {formatDateTime(booking.expires_at)}
                                </strong>
                            </div>
                        )}

                        {queuePosition !== null &&
                            booking.status === 'waiting_verification' && (
                                <div
                                    className={cn(
                                        'flex items-center justify-between rounded-[10px] px-2.5 py-1.5 text-[11px]',
                                        queuePosition === 1
                                            ? 'bg-[#E8402F]/8 text-[#C42D1E]'
                                            : 'bg-[#F8F8F9] text-[#6B7078]',
                                    )}
                                >
                                    <span className="font-semibold">
                                        {queuePosition === 1
                                            ? 'Prioritas FIFO #1 (Tertua)'
                                            : `Antrean FIFO #${queuePosition}`}
                                    </span>
                                    {queuePosition > 1 && (
                                        <span>
                                            Ada antrean lebih awal di atas
                                        </span>
                                    )}
                                </div>
                            )}
                    </div>
                </div>
            </div>

            {/* Customer + Showtime + Seats Compact Row */}
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div className="rounded-[14px] border border-[#EEF0F2] bg-[#F8F8F9] p-3 text-xs">
                    <p className="text-[11px] text-[#8A8F98]">Pembeli</p>
                    <p className="mt-0.5 font-bold text-[#23262D]">
                        {booking.user.name}
                    </p>
                    <p className="truncate text-[11px] text-[#6B7078]">
                        {booking.user.email}
                    </p>
                </div>

                {showtime && (
                    <div className="rounded-[14px] border border-[#EEF0F2] bg-[#F8F8F9] p-3 text-xs">
                        <p className="text-[11px] text-[#8A8F98]">
                            Film &amp; Jadwal
                        </p>
                        <p className="mt-0.5 truncate font-bold text-[#23262D]">
                            {showtime.movie.title}
                        </p>
                        <p className="truncate text-[11px] text-[#6B7078]">
                            {showtime.studio.cinema.name} ·{' '}
                            {showtime.studio.name} · {showtime.show_date}{' '}
                            {showtime.starts_at_time}
                        </p>
                    </div>
                )}
            </div>

            {/* Seats Breakdown */}
            <div className="rounded-[14px] border border-[#EEF0F2] bg-white p-3">
                <div className="mb-2 flex items-center justify-between">
                    <span className="text-xs font-semibold text-[#23262D]">
                        Kursi Dipesan ({seats.length || booking.seat_count})
                    </span>
                    <span className="text-[11px] text-[#8A8F98]">
                        Dibuat {formatDateTime(booking.created_at)}
                    </span>
                </div>

                <div className="flex flex-wrap gap-2">
                    {seats.map((seat) => {
                        const lockBadge = SEAT_LOCK_BADGE_MAP[seat.lock_status];

                        return (
                            <div
                                key={seat.id}
                                className="inline-flex items-center gap-2 rounded-[10px] border border-[#EEF0F2] bg-[#F8F8F9] px-2.5 py-1.5 text-xs"
                            >
                                <span className="font-mono font-bold text-[#23262D]">
                                    {seat.seat_code}
                                </span>
                                <Badge
                                    variant={
                                        seat.seat_type === 'vip'
                                            ? 'red'
                                            : 'neutral'
                                    }
                                    className="px-1.5 py-0.5 text-[10px]"
                                >
                                    {seat.seat_type === 'vip' ? 'VIP' : 'Reg'}
                                </Badge>
                                <Badge
                                    variant={lockBadge.variant}
                                    className="px-1.5 py-0.5 text-[10px]"
                                >
                                    {lockBadge.label}
                                </Badge>
                                <span className="text-[11px] font-semibold text-[#6B7078]">
                                    {formatBookingCurrency(
                                        seat.unit_price,
                                        booking.currency,
                                    )}
                                </span>
                            </div>
                        );
                    })}
                </div>
            </div>

            {/* Terminal Decision Info (Confirmed / Rejected) */}
            {booking.status === 'confirmed' && booking.eticket_code && (
                <div className="flex flex-wrap items-center justify-between gap-2 rounded-[14px] border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-xs">
                    <div>
                        <p className="text-[11px] font-medium text-emerald-700">
                            E-Ticket Diterbitkan
                        </p>
                        <p className="font-mono text-sm font-bold text-emerald-900">
                            {booking.eticket_code}
                        </p>
                    </div>
                    {booking.verifier && (
                        <span className="text-[11px] text-emerald-800">
                            Oleh {booking.verifier.name} ·{' '}
                            {formatDateTime(booking.verified_at)}
                        </span>
                    )}
                </div>
            )}

            {booking.status === 'rejected' && booking.rejection_reason && (
                <div className="rounded-[14px] border border-[#E8402F]/25 bg-[#FFF5F4] px-3.5 py-2.5 text-xs">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="text-[11px] font-semibold text-[#B83225]">
                            Alasan Penolakan
                        </span>
                        {booking.verifier && (
                            <span className="text-[11px] text-[#8A8F98]">
                                Oleh {booking.verifier.name} ·{' '}
                                {formatDateTime(booking.verified_at)}
                            </span>
                        )}
                    </div>
                    <p className="mt-1 text-[#23262D]">
                        {booking.rejection_reason}
                    </p>
                </div>
            )}
        </div>
    );
}
