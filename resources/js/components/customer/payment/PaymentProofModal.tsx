import { Badge, Button, Modal } from '@/components/ui';
import { formatCurrency } from '@/lib/format';
import type { CurrencyConfig, PaymentProof } from '@/types';
import { formatDateTimeId } from './paymentUtils';

export interface PaymentProofModalProps {
    open: boolean;
    onClose: () => void;
    payment: PaymentProof | null;
    bookingCode: string;
    currency?: CurrencyConfig;
}

export function PaymentProofModal({
    open,
    onClose,
    payment,
    bookingCode,
    currency,
}: PaymentProofModalProps) {
    if (!payment) {
        return null;
    }

    const isPdf = payment.proof_mime.toLowerCase().includes('pdf');
    const proofUrl = payment.proof_url ?? null;

    return (
        <Modal
            open={open}
            onClose={onClose}
            size="lg"
            title="Bukti Pembayaran"
            description={`Pesanan ${bookingCode} · ${payment.payment_method_snapshot.name}`}
            footer={
                <>
                    {proofUrl && (
                        <a
                            href={proofUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex h-9 items-center justify-center rounded-[10px] border border-[var(--border-control)] bg-[var(--bg-surface)] px-3.5 text-xs font-semibold text-[var(--text-primary)] shadow-[var(--shadow-card)] focus-ring transition-colors hover:border-[var(--border-control-hover)] hover:bg-[var(--bg-elevated)]"
                        >
                            Buka di Tab Baru
                        </a>
                    )}
                    <Button
                        type="button"
                        variant="secondary"
                        size="sm"
                        onClick={onClose}
                    >
                        Tutup
                    </Button>
                </>
            }
        >
            <div className="space-y-4">
                <div className="grid grid-cols-1 gap-3 rounded-[16px] border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-3.5 text-xs sm:grid-cols-3">
                    <div>
                        <p className="text-[11px] text-[var(--text-muted)]">
                            Metode
                        </p>
                        <p className="mt-0.5 font-semibold text-[var(--text-primary)]">
                            {payment.payment_method_snapshot.name}
                        </p>
                    </div>
                    <div>
                        <p className="text-[11px] text-[var(--text-muted)]">
                            Nominal
                        </p>
                        <p className="mt-0.5 font-mono font-bold text-[var(--text-primary)] tabular-nums">
                            {formatCurrency(payment.amount, currency)}
                        </p>
                    </div>
                    <div>
                        <p className="text-[11px] text-[var(--text-muted)]">
                            Waktu Unggah
                        </p>
                        <p className="mt-0.5 font-medium text-[var(--text-primary)]">
                            {formatDateTimeId(payment.uploaded_at)}
                        </p>
                    </div>
                    {payment.sender_name && (
                        <div>
                            <p className="text-[11px] text-[var(--text-muted)]">
                                Nama Pengirim
                            </p>
                            <p className="mt-0.5 font-medium text-[var(--text-primary)]">
                                {payment.sender_name}
                            </p>
                        </div>
                    )}
                    <div>
                        <p className="text-[11px] text-[var(--text-muted)]">
                            Status Verifikasi
                        </p>
                        <div className="mt-1">
                            <Badge
                                variant={
                                    payment.status === 'approved'
                                        ? 'success'
                                        : payment.status === 'rejected'
                                          ? 'danger'
                                          : 'info'
                                }
                            >
                                {payment.status === 'approved'
                                    ? 'Disetujui'
                                    : payment.status === 'rejected'
                                      ? 'Ditolak'
                                      : 'Menunggu Verifikasi'}
                            </Badge>
                        </div>
                    </div>
                    {payment.customer_note && (
                        <div className="sm:col-span-3">
                            <p className="text-[11px] text-[var(--text-muted)]">
                                Catatan Pembeli
                            </p>
                            <p className="mt-0.5 text-[var(--text-secondary)]">
                                {payment.customer_note}
                            </p>
                        </div>
                    )}
                </div>

                {proofUrl ? (
                    isPdf ? (
                        <div className="overflow-hidden rounded-[16px] border border-[var(--border-subtle)] bg-[var(--bg-seatmap)]">
                            <iframe
                                src={proofUrl}
                                title={`Bukti pembayaran ${bookingCode}`}
                                className="h-[420px] w-full bg-white"
                            />
                        </div>
                    ) : (
                        <div className="flex items-center justify-center overflow-hidden rounded-[16px] border border-[var(--border-subtle)] bg-[var(--bg-seatmap)] p-3">
                            <img
                                src={proofUrl}
                                alt={`Bukti pembayaran ${bookingCode}`}
                                className="max-h-[420px] w-auto rounded-[12px] object-contain shadow-[var(--shadow-card)]"
                            />
                        </div>
                    )
                ) : (
                    <div className="rounded-[16px] border border-dashed border-[var(--border-control)] bg-[var(--bg-elevated)] p-6 text-center text-xs text-[var(--text-muted)]">
                        Pratinjau berkas bukti pembayaran tidak tersedia.
                    </div>
                )}
            </div>
        </Modal>
    );
}
