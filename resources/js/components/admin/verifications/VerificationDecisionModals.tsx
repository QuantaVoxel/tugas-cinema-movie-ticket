import type { FormEvent } from 'react';
import { Button, Modal, Textarea } from '@/components/ui';
import { cn } from '@/lib/utils';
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
                        variant="outline"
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
                <div className="space-y-3 rounded-[14px] border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-4 text-xs">
                    <div className="flex items-center justify-between gap-4">
                        <span className="text-[var(--text-muted)]">
                            Nominal Tagihan
                        </span>
                        <span className="font-mono font-bold text-[var(--text-primary)] tabular-nums">
                            {formatBookingCurrency(
                                booking.total_amount,
                                booking.currency,
                            )}
                        </span>
                    </div>
                    <div className="flex items-center justify-between gap-4">
                        <span className="text-[var(--text-muted)]">Kursi</span>
                        <span className="text-right font-mono font-semibold text-[var(--text-primary)]">
                            {seatCodes.length > 0
                                ? seatCodes.join(', ')
                                : `${booking.seat_count} kursi`}
                        </span>
                    </div>
                    <p className="border-t border-[var(--border-subtle)] pt-2.5 text-[11px] leading-relaxed text-[var(--text-secondary)]">
                        Status pesanan akan berubah menjadi{' '}
                        <strong className="font-semibold text-[var(--status-success-text)]">
                            confirmed
                        </strong>
                        , kursi dikunci permanen sebagai{' '}
                        <strong className="font-semibold text-[var(--accent-secondary-ink)]">
                            BUYOUT
                        </strong>
                        , dan E-Ticket langsung tersedia bagi pembeli.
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
    const formId = 'reject-verification-form';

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
            footer={
                <>
                    <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        disabled={processing}
                        onClick={onClose}
                    >
                        Batal
                    </Button>
                    <Button
                        type="submit"
                        form={formId}
                        variant="primary"
                        size="sm"
                        isLoading={processing}
                    >
                        Tolak &amp; Lepas Kursi
                    </Button>
                </>
            }
        >
            <form id={formId} onSubmit={onSubmit} className="space-y-4">
                <div className="rounded-[12px] border border-[var(--status-danger-border)] bg-[var(--status-danger-bg)] px-3.5 py-2.5 text-xs leading-relaxed text-[var(--status-danger-text)]">
                    Tindakan penolakan bersifat permanen untuk pesanan ini.
                    Kursi yang tertahan akan langsung dilepas agar dapat dipesan
                    kembali oleh pembeli lain.
                </div>

                <div className="space-y-1.5">
                    <p className="text-[11px] font-medium text-[var(--text-muted)]">
                        Template alasan cepat
                    </p>
                    <div className="flex flex-wrap gap-1.5">
                        {REJECTION_PRESETS.map((preset) => {
                            const isSelected = reason.trim() === preset;

                            return (
                                <button
                                    key={preset}
                                    type="button"
                                    onClick={() => onChangeReason(preset)}
                                    className={cn(
                                        'cursor-pointer rounded-[10px] border px-2.5 py-1.5 text-left text-[11px] focus-ring transition-colors',
                                        isSelected
                                            ? 'border-[var(--accent-secondary-ink)] bg-[var(--accent-secondary-soft)] font-semibold text-[var(--text-primary)]'
                                            : 'border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[var(--text-secondary)] hover:border-[var(--border-control)] hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)]',
                                    )}
                                >
                                    {preset}
                                </button>
                            );
                        })}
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
            </form>
        </Modal>
    );
}
