import type { FormEvent } from 'react';
import { Button, Modal, Textarea } from '@/components/ui';
import type { Booking } from '@/types';
import { formatBookingCurrency } from './types';

const REJECTION_PRESETS = [
    'Nominal transfer tidak sesuai total tagihan.',
    'Bukti transfer buram atau informasi pengirim tidak terbaca.',
    'Mutasi transfer tidak ditemukan pada rekening tujuan.',
];

export interface ApproveConfirmModalProps {
    booking: Booking | null;
    open: boolean;
    processing: boolean;
    onClose: () => void;
    onConfirm: () => void;
}

export function ApproveConfirmModal({
    booking,
    open,
    processing,
    onClose,
    onConfirm,
}: ApproveConfirmModalProps) {
    const seatCodes = (booking?.seats ?? []).map((s) => s.seat_code);

    return (
        <Modal
            open={open && Boolean(booking)}
            onClose={() => {
                if (!processing) {
                    onClose();
                }
            }}
            title="Setujui Pembayaran & Terbitkan E-Ticket?"
            description={
                booking
                    ? `Pesanan ${booking.booking_code} atas nama ${booking.user?.name ?? 'Pembeli'} akan dikonfirmasi.`
                    : undefined
            }
            size="sm"
            footer={
                <>
                    <Button
                        type="button"
                        variant="secondary"
                        size="sm"
                        disabled={processing}
                        onClick={onClose}
                    >
                        Batal
                    </Button>
                    <Button
                        type="button"
                        variant="primary"
                        size="sm"
                        isLoading={processing}
                        onClick={onConfirm}
                    >
                        Setujui (Terbitkan E-Ticket)
                    </Button>
                </>
            }
        >
            {booking && (
                <div className="space-y-3 rounded-[14px] bg-[#F8F8F9] p-4 text-xs">
                    <div className="flex items-center justify-between">
                        <span className="text-[#8A8F98]">Nominal Tagihan</span>
                        <span className="font-bold text-[#23262D]">
                            {formatBookingCurrency(
                                booking.total_amount,
                                booking.currency,
                            )}
                        </span>
                    </div>
                    <div className="flex items-center justify-between gap-4">
                        <span className="text-[#8A8F98]">Kursi</span>
                        <span className="text-right font-semibold text-[#23262D]">
                            {seatCodes.length > 0
                                ? seatCodes.join(', ')
                                : `${booking.seat_count} kursi`}
                        </span>
                    </div>
                    <p className="border-t border-[#EEF0F2] pt-2.5 text-[11px] leading-relaxed text-[#6B7078]">
                        Status pesanan akan berubah menjadi{' '}
                        <strong className="text-[#23262D]">confirmed</strong>,
                        kursi dikunci permanen sebagai{' '}
                        <strong className="text-[#1D7FA8]">BUYOUT</strong>, dan
                        E-Ticket langsung tersedia bagi pembeli.
                    </p>
                </div>
            )}
        </Modal>
    );
}

export interface RejectReasonModalProps {
    booking: Booking | null;
    open: boolean;
    reason: string;
    error?: string;
    clientError?: string;
    processing: boolean;
    onChangeReason: (value: string) => void;
    onClose: () => void;
    onSubmit: (event: FormEvent<HTMLFormElement>) => void;
}

export function RejectReasonModal({
    booking,
    open,
    reason,
    error,
    clientError,
    processing,
    onChangeReason,
    onClose,
    onSubmit,
}: RejectReasonModalProps) {
    const displayedError = clientError || error;
    const trimmedLength = reason.trim().length;

    return (
        <Modal
            open={open && Boolean(booking)}
            onClose={() => {
                if (!processing) {
                    onClose();
                }
            }}
            title="Tolak Pembayaran"
            description={
                booking
                    ? `Pesanan ${booking.booking_code} akan ditolak dan kursinya dilepas kembali ke peta kursi.`
                    : undefined
            }
            size="md"
        >
            <form onSubmit={onSubmit} className="space-y-4">
                <div className="space-y-1.5">
                    <p className="text-[11px] font-medium text-[#8A8F98]">
                        Template alasan cepat
                    </p>
                    <div className="flex flex-wrap gap-1.5">
                        {REJECTION_PRESETS.map((preset) => (
                            <button
                                key={preset}
                                type="button"
                                onClick={() => onChangeReason(preset)}
                                className="cursor-pointer rounded-[10px] border border-[#E6E8EB] bg-[#F8F8F9] px-2.5 py-1 text-left text-[11px] text-[#6B7078] focus-ring-blue transition-colors hover:border-[#D5D8DD] hover:bg-[#F3F4F6] hover:text-[#23262D]"
                            >
                                {preset}
                            </button>
                        ))}
                    </div>
                </div>

                <Textarea
                    name="rejection_reason"
                    label="Alasan Penolakan (Wajib)"
                    placeholder="Contoh: Nominal transfer tidak sesuai total tagihan atau bukti transfer buram/tidak terbaca."
                    value={reason}
                    onChange={(e) => onChangeReason(e.target.value)}
                    error={displayedError}
                    hint={`Minimal 5 karakter (${trimmedLength}/5). Alasan ini akan tampil di halaman riwayat pembeli.`}
                    required
                />

                <div className="flex items-center justify-end gap-2.5 pt-1">
                    <Button
                        type="button"
                        variant="secondary"
                        size="sm"
                        disabled={processing}
                        onClick={onClose}
                    >
                        Batal
                    </Button>
                    <Button
                        type="submit"
                        variant="primary"
                        size="sm"
                        isLoading={processing}
                    >
                        Tolak &amp; Lepas Kursi
                    </Button>
                </div>
            </form>
        </Modal>
    );
}
