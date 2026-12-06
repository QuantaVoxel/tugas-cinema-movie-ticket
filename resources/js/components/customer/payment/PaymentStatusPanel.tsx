import { Link } from '@inertiajs/react';
import {
    index as ticketsIndex,
    show as ticketShow,
} from '@/actions/App/Http/Controllers/Customer/TicketController';
import { Badge, Button } from '@/components/ui';
import { home } from '@/routes';
import type { Booking } from '@/types';
import { BOOKING_STATUS_BADGE_MAP, formatDateTimeId } from './paymentUtils';

export interface PaymentStatusPanelProps {
    booking: Booking;
    onOpenProofModal: () => void;
}

export function PaymentStatusPanel({
    booking,
    onOpenProofModal,
}: PaymentStatusPanelProps) {
    const statusBadge = BOOKING_STATUS_BADGE_MAP[booking.status];
    const latestPayment = booking.latest_payment;

    const statusCopy = (() => {
        switch (booking.status) {
            case 'waiting_verification':
                return {
                    title: 'Bukti Pembayaran Sedang Diverifikasi',
                    description:
                        'Tim Admin kami sedang memeriksa bukti transfer Anda sesuai antrean FIFO. Kursi Anda tetap terkunci aman.',
                };
            case 'confirmed':
                return {
                    title: 'Pembayaran Terkonfirmasi & Lunas',
                    description:
                        'Pembayaran Anda telah disetujui Admin. Kursi berstatus BUYOUT dan E-Ticket resmi sudah diterbitkan.',
                };
            case 'rejected':
                return {
                    title: 'Pembayaran Ditolak Admin',
                    description:
                        'Pesanan tidak dapat dilanjutkan dan kursi telah dilepas kembali ke peta kursi.',
                };
            case 'expired':
                return {
                    title: 'Pesanan Kedaluwarsa',
                    description:
                        'Batas waktu hold 15 menit berakhir sebelum bukti pembayaran diterima. Kursi telah dilepas kembali.',
                };
            default:
                return {
                    title: 'Pesanan Dibatalkan',
                    description:
                        'Pesanan ini telah dibatalkan dan kursi telah dilepas kembali agar dapat dipesan ulang.',
                };
        }
    })();

    return (
        <section className="flex flex-col justify-between rounded-[20px] border border-[#EEF0F2] bg-white p-5 shadow-[0_10px_30px_rgba(30,40,60,0.05)] sm:p-6 lg:h-full lg:min-h-0">
            <div className="scrollbar-thin space-y-4 overflow-y-auto">
                <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                        <h2 className="text-base font-bold text-[#23262D]">
                            {statusCopy.title}
                        </h2>
                        <p className="mt-1 text-xs leading-relaxed text-[#6B7078]">
                            {statusCopy.description}
                        </p>
                    </div>
                    <Badge variant={statusBadge.variant}>
                        {statusBadge.label}
                    </Badge>
                </div>

                {booking.status === 'confirmed' && booking.eticket_code && (
                    <div className="flex flex-wrap items-center justify-between gap-3 rounded-[16px] border border-emerald-200 bg-emerald-50 px-4 py-3.5">
                        <div>
                            <p className="text-[11px] font-medium text-emerald-700">
                                Kode E-Ticket Resmi
                            </p>
                            <p className="mt-0.5 font-mono text-lg font-bold tracking-wide text-emerald-900">
                                {booking.eticket_code}
                            </p>
                        </div>
                        <Link href={ticketShow.url(booking.id)}>
                            <Button variant="accent" size="sm">
                                Buka E-Ticket
                            </Button>
                        </Link>
                    </div>
                )}

                {booking.status === 'rejected' && (
                    <div
                        data-testid="payment-rejection-reason"
                        className="rounded-[16px] border border-[#E8402F]/30 bg-[#FFF5F4] px-4 py-3.5"
                    >
                        <p className="text-[11px] font-semibold text-[#B83225]">
                            Alasan Penolakan Admin
                        </p>
                        <p className="mt-1 text-xs leading-relaxed font-medium text-[#23262D]">
                            {booking.rejection_reason ??
                                'Bukti pembayaran tidak dapat diverifikasi oleh Admin.'}
                        </p>
                        {booking.verified_at && (
                            <p className="mt-1.5 text-[11px] text-[#8A8F98]">
                                Diputuskan pada{' '}
                                {formatDateTimeId(booking.verified_at)}
                            </p>
                        )}
                    </div>
                )}

                {latestPayment && (
                    <div className="space-y-2.5 rounded-[16px] bg-[#F8F8F9] p-4 text-xs">
                        <div className="flex items-center justify-between gap-2">
                            <span className="text-[#8A8F98]">
                                Metode Pembayaran
                            </span>
                            <span className="font-semibold text-[#23262D]">
                                {latestPayment.payment_method_snapshot.name}
                            </span>
                        </div>
                        <div className="flex items-center justify-between gap-2">
                            <span className="text-[#8A8F98]">Waktu Unggah</span>
                            <span className="font-medium text-[#23262D]">
                                {formatDateTimeId(latestPayment.uploaded_at)}
                            </span>
                        </div>
                        {latestPayment.sender_name && (
                            <div className="flex items-center justify-between gap-2">
                                <span className="text-[#8A8F98]">
                                    Nama Pengirim
                                </span>
                                <span className="font-medium text-[#23262D]">
                                    {latestPayment.sender_name}
                                </span>
                            </div>
                        )}
                        {latestPayment.customer_note && (
                            <div className="border-t border-[#EEF0F2] pt-2">
                                <span className="text-[#8A8F98]">Catatan:</span>
                                <p className="mt-0.5 text-[#23262D]">
                                    {latestPayment.customer_note}
                                </p>
                            </div>
                        )}
                        {latestPayment.proof_url && (
                            <div className="pt-1.5">
                                <Button
                                    type="button"
                                    variant="outline"
                                    size="sm"
                                    onClick={onOpenProofModal}
                                >
                                    Lihat Pratinjau Bukti Bayar
                                </Button>
                            </div>
                        )}
                    </div>
                )}
            </div>

            <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-[#EEF0F2] pt-4">
                <Link href={ticketsIndex.url()}>
                    <Button variant="secondary" size="sm">
                        Lihat Tiket Saya
                    </Button>
                </Link>

                {booking.status === 'confirmed' ? (
                    <Link href={ticketShow.url(booking.id)}>
                        <Button variant="primary" size="md">
                            Lihat E-Ticket Digital
                        </Button>
                    </Link>
                ) : (
                    <Link href={home.url()}>
                        <Button variant="primary" size="md">
                            {booking.status === 'waiting_verification'
                                ? 'Kembali ke Beranda'
                                : 'Pesan Kursi Baru'}
                        </Button>
                    </Link>
                )}
            </div>
        </section>
    );
}
