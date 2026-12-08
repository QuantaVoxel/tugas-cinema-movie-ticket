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
        <section className="flex h-full flex-col justify-between rounded-[20px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 shadow-[var(--shadow-card)] sm:p-6">
            <div className="space-y-4">
                <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="min-w-0 flex-1">
                        <h2 className="font-display text-base font-bold text-[var(--text-primary)]">
                            {statusCopy.title}
                        </h2>
                        <p className="mt-1 text-xs leading-relaxed text-[var(--text-secondary)]">
                            {statusCopy.description}
                        </p>
                    </div>
                    <Badge variant={statusBadge.variant} className="shrink-0">
                        {statusBadge.label}
                    </Badge>
                </div>

                {booking.status === 'waiting_verification' && (
                    <div className="rounded-[16px] border border-[var(--status-info-border)] bg-[var(--status-info-bg)] px-4 py-3.5 text-xs">
                        <p className="font-semibold text-[var(--status-info-text)]">
                            Dalam Antrean Verifikasi FIFO
                        </p>
                        <p className="mt-1 leading-relaxed text-[var(--text-secondary)]">
                            Hold timer 15 menit dihentikan sementara bukti Anda
                            diperiksa. E-Ticket akan otomatis diterbitkan begitu
                            Admin menyetujui pembayaran.
                        </p>
                    </div>
                )}

                {booking.status === 'confirmed' && booking.eticket_code && (
                    <div className="flex flex-wrap items-center justify-between gap-3 rounded-[16px] border border-[var(--status-success-border)] bg-[var(--status-success-bg)] px-4 py-3.5">
                        <div>
                            <p className="text-[11px] font-semibold text-[var(--status-success-text)]">
                                Kode E-Ticket Resmi
                            </p>
                            <p className="mt-0.5 font-mono text-lg font-bold tracking-wide text-[var(--text-primary)]">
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
                        className="rounded-[16px] border border-[var(--status-danger-border)] bg-[var(--status-danger-bg)] px-4 py-3.5"
                    >
                        <p className="text-[11px] font-semibold text-[var(--status-danger-text)]">
                            Alasan Penolakan Admin
                        </p>
                        <p className="mt-1 text-xs leading-relaxed font-medium text-[var(--text-primary)]">
                            {booking.rejection_reason ??
                                'Bukti pembayaran tidak dapat diverifikasi oleh Admin.'}
                        </p>
                        {booking.verified_at && (
                            <p className="mt-1.5 text-[11px] text-[var(--text-muted)]">
                                Diputuskan pada{' '}
                                {formatDateTimeId(booking.verified_at)}
                            </p>
                        )}
                    </div>
                )}

                {latestPayment && (
                    <div className="space-y-2.5 rounded-[16px] border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-4 text-xs">
                        <div className="flex items-center justify-between gap-2">
                            <span className="text-[var(--text-muted)]">
                                Metode Pembayaran
                            </span>
                            <span className="font-semibold text-[var(--text-primary)]">
                                {latestPayment.payment_method_snapshot.name}
                            </span>
                        </div>
                        <div className="flex items-center justify-between gap-2">
                            <span className="text-[var(--text-muted)]">
                                Waktu Unggah
                            </span>
                            <span className="font-medium text-[var(--text-primary)]">
                                {formatDateTimeId(latestPayment.uploaded_at)}
                            </span>
                        </div>
                        {latestPayment.sender_name && (
                            <div className="flex items-center justify-between gap-2">
                                <span className="text-[var(--text-muted)]">
                                    Nama Pengirim
                                </span>
                                <span className="font-medium text-[var(--text-primary)]">
                                    {latestPayment.sender_name}
                                </span>
                            </div>
                        )}
                        {latestPayment.customer_note && (
                            <div className="border-t border-[var(--border-subtle)] pt-2">
                                <span className="text-[var(--text-muted)]">
                                    Catatan:
                                </span>
                                <p className="mt-0.5 text-[var(--text-secondary)]">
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

            <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-[var(--border-subtle)] pt-4">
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
