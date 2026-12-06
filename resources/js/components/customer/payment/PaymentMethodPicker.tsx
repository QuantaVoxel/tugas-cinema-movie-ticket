import { useMemo } from 'react';
import { Badge, Button, Tabs, type TabItem } from '@/components/ui';
import { formatCurrency } from '@/lib/format';
import { cn } from '@/lib/utils';
import type { CurrencyConfig, PaymentMethod, PaymentMethodType } from '@/types';
import { PAYMENT_METHOD_TYPE_LABEL } from './paymentUtils';

export interface PaymentMethodPickerProps {
    paymentMethods: PaymentMethod[];
    selectedMethodId: number | '';
    onSelectMethod: (methodId: number) => void;
    totalAmount: number;
    currency?: CurrencyConfig;
    copiedKey: string | null;
    onCopy: (key: string, value: string) => void;
    onPreviewQr: (method: PaymentMethod) => void;
    error?: string;
}

const ORDERED_TYPES: readonly PaymentMethodType[] = [
    'bank_transfer',
    'ewallet',
    'qris',
];

export function PaymentMethodPicker({
    paymentMethods,
    selectedMethodId,
    onSelectMethod,
    totalAmount,
    currency,
    copiedKey,
    onCopy,
    onPreviewQr,
    error,
}: PaymentMethodPickerProps) {
    const selectedMethod = useMemo(
        () =>
            paymentMethods.find((method) => method.id === selectedMethodId) ??
            paymentMethods[0] ??
            null,
        [paymentMethods, selectedMethodId],
    );

    const activeCategory: PaymentMethodType =
        selectedMethod?.type ?? 'bank_transfer';

    const categoryTabs: TabItem<PaymentMethodType>[] = useMemo(
        () =>
            ORDERED_TYPES.map((type) => {
                const count = paymentMethods.filter(
                    (method) => method.type === type,
                ).length;

                return {
                    value: type,
                    label: PAYMENT_METHOD_TYPE_LABEL[type],
                    count,
                    disabled: count === 0,
                };
            }),
        [paymentMethods],
    );

    const methodsInCategory = useMemo(
        () => paymentMethods.filter((method) => method.type === activeCategory),
        [paymentMethods, activeCategory],
    );

    const handleCategoryChange = (nextCategory: PaymentMethodType) => {
        const firstMethod = paymentMethods.find(
            (method) => method.type === nextCategory,
        );
        if (firstMethod) {
            onSelectMethod(firstMethod.id);
        }
    };

    if (paymentMethods.length === 0) {
        return (
            <div className="rounded-[16px] border border-dashed border-[#D5D8DD] bg-[#F8F8F9] p-5 text-center">
                <p className="text-xs font-semibold text-[#23262D]">
                    Belum ada metode pembayaran manual yang aktif.
                </p>
                <p className="mt-1 text-[11px] text-[#8A8F98]">
                    Silakan hubungi Admin bioskop untuk informasi pembayaran.
                </p>
            </div>
        );
    }

    return (
        <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-sm text-[#23262D]">
                    <span className="font-bold">1. Pilih</span>{' '}
                    <span className="font-normal text-[#6B7078]">
                        Metode &amp; Instruksi Bayar
                    </span>
                </h2>

                <Tabs
                    items={categoryTabs}
                    value={activeCategory}
                    onChange={handleCategoryChange}
                    variant="segmented"
                    size="sm"
                    ariaLabel="Kategori metode pembayaran"
                />
            </div>

            {/* Provider selector pills when multiple methods exist in the active category */}
            {methodsInCategory.length > 1 && (
                <div
                    role="radiogroup"
                    aria-label="Pilih penyedia pembayaran"
                    className="flex flex-wrap items-center gap-1.5"
                >
                    {methodsInCategory.map((method) => {
                        const isSelected = selectedMethod?.id === method.id;

                        return (
                            <button
                                key={method.id}
                                type="button"
                                role="radio"
                                aria-checked={isSelected}
                                onClick={() => onSelectMethod(method.id)}
                                className={cn(
                                    'inline-flex cursor-pointer items-center gap-1.5 rounded-[10px] border px-3 py-1.5 text-xs font-semibold focus-ring-blue transition-all duration-150',
                                    isSelected
                                        ? 'border-[#3FA9D8] bg-[#6DBFE6]/12 text-[#1D7FA8]'
                                        : 'border-[#EEF0F2] bg-[#F8F8F9] text-[#6B7078] hover:border-[#D5D8DD] hover:text-[#23262D]',
                                )}
                            >
                                <span
                                    className={cn(
                                        'h-2 w-2 rounded-full',
                                        isSelected
                                            ? 'bg-[#3FA9D8]'
                                            : 'bg-[#C9CCD2]',
                                    )}
                                    aria-hidden="true"
                                />
                                <span>{method.name}</span>
                            </button>
                        );
                    })}
                </div>
            )}

            {/* Focused Selected Method Instruction Card */}
            {selectedMethod && (
                <div className="rounded-[16px] border border-[#6DBFE6]/40 bg-[#F8F8F9] p-3.5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                            <span className="text-sm font-bold text-[#23262D]">
                                {selectedMethod.name}
                            </span>
                            <Badge
                                variant={
                                    selectedMethod.type === 'qris'
                                        ? 'red'
                                        : selectedMethod.type ===
                                            'bank_transfer'
                                          ? 'blue'
                                          : 'neutral'
                                }
                            >
                                {PAYMENT_METHOD_TYPE_LABEL[selectedMethod.type]}
                            </Badge>
                        </div>

                        <button
                            type="button"
                            onClick={() =>
                                onCopy('method-amount', String(totalAmount))
                            }
                            className="cursor-pointer rounded-[8px] bg-white px-2.5 py-1 text-[11px] font-semibold text-[#1D7FA8] shadow-[0_1px_4px_rgba(30,40,60,0.06)] focus-ring-blue transition-colors hover:bg-[#6DBFE6]/10"
                        >
                            {copiedKey === 'method-amount'
                                ? 'Nominal Tersalin!'
                                : `Salin ${formatCurrency(totalAmount, currency)}`}
                        </button>
                    </div>

                    {selectedMethod.type === 'qris' ? (
                        <div className="mt-2.5 flex flex-wrap items-center gap-3.5 rounded-[12px] bg-white p-3">
                            {selectedMethod.qr_code_url ? (
                                <button
                                    type="button"
                                    onClick={() => onPreviewQr(selectedMethod)}
                                    className="h-16 w-16 shrink-0 cursor-pointer overflow-hidden rounded-[10px] border border-[#E6E8EB] bg-white p-1 focus-ring-blue transition-transform hover:scale-105"
                                    aria-label={`Perbesar QRIS ${selectedMethod.name}`}
                                >
                                    <img
                                        src={selectedMethod.qr_code_url}
                                        alt={`QR Code ${selectedMethod.name}`}
                                        className="h-full w-full object-contain"
                                    />
                                </button>
                            ) : (
                                <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-[10px] border border-dashed border-[#D5D8DD] text-[10px] text-[#8A8F98]">
                                    Tanpa QR
                                </div>
                            )}

                            <div className="min-w-0 flex-1 space-y-1.5">
                                <p className="truncate text-xs font-semibold text-[#23262D]">
                                    {selectedMethod.account_holder ??
                                        'QRIS Merchant'}
                                </p>
                                <div className="flex flex-wrap items-center gap-2">
                                    {selectedMethod.qr_code_url && (
                                        <>
                                            <Button
                                                type="button"
                                                variant="outline"
                                                size="sm"
                                                onClick={() =>
                                                    onPreviewQr(selectedMethod)
                                                }
                                            >
                                                Perbesar QRIS
                                            </Button>
                                            <a
                                                href={
                                                    selectedMethod.qr_code_url
                                                }
                                                download
                                                className="inline-flex h-9 items-center rounded-[10px] bg-[#F3F4F6] px-3 text-xs font-medium text-[#23262D] focus-ring-blue transition-colors hover:bg-[#E8E9EC]"
                                            >
                                                Unduh QR
                                            </a>
                                        </>
                                    )}
                                </div>
                            </div>
                        </div>
                    ) : (
                        <div className="mt-2.5 flex flex-wrap items-center justify-between gap-3 rounded-[12px] bg-white px-3.5 py-2.5">
                            <div className="min-w-0">
                                <p className="font-mono text-base leading-tight font-bold tracking-wide text-[#23262D]">
                                    {selectedMethod.account_number ?? '-'}
                                </p>
                                {selectedMethod.account_holder && (
                                    <p className="mt-0.5 text-[11px] text-[#6B7078]">
                                        a.n. {selectedMethod.account_holder}
                                    </p>
                                )}
                            </div>

                            {selectedMethod.account_number && (
                                <Button
                                    type="button"
                                    variant="secondary"
                                    size="sm"
                                    onClick={() =>
                                        onCopy(
                                            `method-${selectedMethod.id}`,
                                            selectedMethod.account_number ?? '',
                                        )
                                    }
                                >
                                    {copiedKey === `method-${selectedMethod.id}`
                                        ? 'Tersalin!'
                                        : 'Salin Nomor'}
                                </Button>
                            )}
                        </div>
                    )}

                    {selectedMethod.instructions && (
                        <p className="mt-2 text-[11px] leading-relaxed text-[#6B7078]">
                            {selectedMethod.instructions}
                        </p>
                    )}
                </div>
            )}

            {error && (
                <p className="text-xs font-medium text-[#B83225]">{error}</p>
            )}
        </div>
    );
}
