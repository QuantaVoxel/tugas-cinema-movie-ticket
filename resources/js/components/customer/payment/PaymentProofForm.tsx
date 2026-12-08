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
            className="flex flex-col overflow-hidden rounded-[20px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] shadow-[var(--shadow-card)]"
        >
            <div className="space-y-5 p-4 sm:p-5">
                {/* Payment Method Picker slot */}
                {children}

                {/* Upload Proof Section */}
                <div className="space-y-3.5 border-t border-[var(--border-subtle)] pt-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                        <h2 className="font-display text-sm text-[var(--text-primary)]">
                            <span className="font-bold">2. Unggah</span>{' '}
                            <span className="font-normal text-[var(--text-secondary)]">
                                Bukti Pembayaran
                            </span>
                        </h2>
                        <span className="rounded-[8px] border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-2 py-0.5 text-[11px] font-medium text-[var(--text-muted)]">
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

                    <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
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

            {/* Grounded / Sticky Bottom Submit Bar */}
            <div className="sticky bottom-0 z-10 flex flex-wrap items-center justify-between gap-3 border-t border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-4 py-3.5 sm:px-5">
                <div className="min-w-0">
                    <p className="truncate text-[11px] font-medium text-[var(--text-muted)]">
                        {selectedMethod
                            ? `Via ${selectedMethod.name}`
                            : 'Pilih metode pembayaran'}
                    </p>
                    <p className="font-display text-base font-bold text-[var(--text-primary)] tabular-nums">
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
