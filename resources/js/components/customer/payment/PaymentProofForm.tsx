import type { FormEvent } from 'react';
import { Button, FileUploader, Input } from '@/components/ui';
import { formatCurrency } from '@/lib/format';
import type { CurrencyConfig, PaymentMethod } from '@/types';

export interface PaymentProofFormProps {
    selectedMethod: PaymentMethod | null;
    totalAmount: number;
    currency?: CurrencyConfig;
    proof: File | null;
    senderName: string;
    customerNote: string;
    errors: {
        proof?: string;
        sender_name?: string;
        customer_note?: string;
        payment_method_id?: string;
    };
    processing: boolean;
    disabled: boolean;
    onProofChange: (file: File | null) => void;
    onSenderNameChange: (value: string) => void;
    onCustomerNoteChange: (value: string) => void;
    onSubmit: (event: FormEvent<HTMLFormElement>) => void;
    children?: React.ReactNode;
}

export function PaymentProofForm({
    selectedMethod,
    totalAmount,
    currency,
    proof,
    senderName,
    customerNote,
    errors,
    processing,
    disabled,
    onProofChange,
    onSenderNameChange,
    onCustomerNoteChange,
    onSubmit,
    children,
}: PaymentProofFormProps) {
    return (
        <form
            onSubmit={onSubmit}
            className="flex flex-col rounded-[20px] border border-[#EEF0F2] bg-white shadow-[0_10px_30px_rgba(30,40,60,0.05)] lg:h-full lg:min-h-0"
        >
            <div className="scrollbar-thin flex-1 space-y-4 overflow-y-auto p-4 sm:p-5">
                {/* Payment Method Picker slot */}
                {children}

                {/* Upload Proof Section */}
                <div className="space-y-3 border-t border-[#EEF0F2] pt-3.5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                        <h2 className="text-sm text-[#23262D]">
                            <span className="font-bold">2. Unggah</span>{' '}
                            <span className="font-normal text-[#6B7078]">
                                Bukti Pembayaran
                            </span>
                        </h2>
                        <span className="text-[11px] text-[#8A8F98]">
                            JPG, PNG, WebP, PDF · maks. 5 MB
                        </span>
                    </div>

                    <FileUploader
                        accept="image/jpeg,image/png,image/webp,application/pdf"
                        maxSizeMb={5}
                        value={proof}
                        disabled={disabled || processing}
                        onChange={onProofChange}
                        error={errors.proof}
                    />

                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                        <Input
                            name="sender_name"
                            label="Nama Pengirim (Opsional)"
                            placeholder="Contoh: Budi Santoso"
                            value={senderName}
                            disabled={disabled || processing}
                            onChange={(e) => onSenderNameChange(e.target.value)}
                            error={errors.sender_name}
                        />
                        <Input
                            name="customer_note"
                            label="Catatan Admin (Opsional)"
                            placeholder="Contoh: Transfer BCA 19:12"
                            value={customerNote}
                            disabled={disabled || processing}
                            onChange={(e) =>
                                onCustomerNoteChange(e.target.value)
                            }
                            error={errors.customer_note}
                        />
                    </div>
                </div>
            </div>

            {/* Sticky Submit Bar */}
            <div className="sticky bottom-0 z-10 flex flex-wrap items-center justify-between gap-3 rounded-b-[20px] border-t border-[#EEF0F2] bg-white px-4 py-3 sm:px-5">
                <div className="min-w-0">
                    <p className="truncate text-[11px] text-[#8A8F98]">
                        {selectedMethod
                            ? `Via ${selectedMethod.name}`
                            : 'Pilih metode pembayaran'}
                    </p>
                    <p className="text-sm font-bold text-[#23262D] tabular-nums">
                        {formatCurrency(totalAmount, currency)}
                    </p>
                </div>

                <Button
                    type="submit"
                    variant="primary"
                    size="md"
                    isLoading={processing}
                    disabled={disabled || !proof || !selectedMethod}
                    className="w-full sm:w-auto"
                >
                    Kirim Bukti Pembayaran
                </Button>
            </div>
        </form>
    );
}
