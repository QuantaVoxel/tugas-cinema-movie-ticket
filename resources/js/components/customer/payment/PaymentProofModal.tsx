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
                            className="inline-flex h-9 items-center justify-center rounded-[10px] border border-[#E6E8EB] bg-white px-3.5 text-xs font-semibold text-[#23262D] focus-ring-blue transition-colors hover:bg-[#F3F4F6]"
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
                <div className="grid grid-cols-1 gap-3 rounded-[16px] bg-[#F8F8F9] p-3.5 text-xs sm:grid-cols-3">
                    <div>
                        <p className="text-[11px] text-[#8A8F98]">Metode</p>
                        <p className="mt-0.5 font-semibold text-[#23262D]">
                            {payment.payment_method_snapshot.name}
                        </p>
                    </div>
                    <div>
                        <p className="text-[11px] text-[#8A8F98]">Nominal</p>
                        <p className="mt-0.5 font-bold text-[#23262D]">
                            {formatCurrency(payment.amount, currency)}
                        </p>
                    </div>
                    <div>
                        <p className="text-[11px] text-[#8A8F98]">
                            Waktu Unggah
                        </p>
                        <p className="mt-0.5 font-medium text-[#23262D]">
                            {formatDateTimeId(payment.uploaded_at)}
                        </p>
                    </div>
                    {payment.sender_name && (
                        <div>
                            <p className="text-[11px] text-[#8A8F98]">
                                Nama Pengirim
                            </p>
                            <p className="mt-0.5 font-medium text-[#23262D]">
                                {payment.sender_name}
                            </p>
                        </div>
                    )}
                    <div>
                        <p className="text-[11px] text-[#8A8F98]">
                            Status Verifikasi
                        </p>
                        <div className="mt-1">
                            <Badge
                                variant={
                                    payment.status === 'approved'
                                        ? 'success'
                                        : payment.status === 'rejected'
                                          ? 'red'
                                          : 'blue'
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
                            <p className="text-[11px] text-[#8A8F98]">
                                Catatan Pembeli
                            </p>
                            <p className="mt-0.5 text-[#23262D]">
                                {payment.customer_note}
                            </p>
                        </div>
                    )}
                </div>

                {proofUrl ? (
                    isPdf ? (
                        <div className="overflow-hidden rounded-[16px] border border-[#EEF0F2] bg-[#F8F8F9]">
                            <iframe
                                src={proofUrl}
                                title={`Bukti pembayaran ${bookingCode}`}
                                className="h-[420px] w-full bg-white"
                            />
                        </div>
                    ) : (
                        <div className="flex items-center justify-center overflow-hidden rounded-[16px] border border-[#EEF0F2] bg-[#F8F8F9] p-3">
                            <img
                                src={proofUrl}
                                alt={`Bukti pembayaran ${bookingCode}`}
                                className="max-h-[420px] w-auto rounded-[12px] object-contain shadow-[0_4px_16px_rgba(30,40,60,0.08)]"
                            />
                        </div>
                    )
                ) : (
                    <div className="rounded-[16px] border border-dashed border-[#D5D8DD] bg-[#F8F8F9] p-6 text-center text-xs text-[#8A8F98]">
                        Pratinjau berkas bukti pembayaran tidak tersedia.
                    </div>
                )}
            </div>
        </Modal>
    );
}
