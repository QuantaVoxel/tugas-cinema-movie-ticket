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

function CopyIcon({ copied }: { copied: boolean }) {
    if (copied) {
        return (
            <svg
                width="13"
                height="13"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.3"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
            >
                <polyline points="20 6 9 17 4 12" />
            </svg>
        );
    }

    return (
        <svg
            width="13"
            height="13"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
        >
            <rect width="14" height="14" x="8" y="8" rx="2" />
            <path d="M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2" />
        </svg>
    );
}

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
            <div className="rounded-[16px] border border-dashed border-[var(--border-control)] bg-[var(--bg-elevated)] p-6 text-center">
                <p className="text-xs font-semibold text-[var(--text-primary)]">
                    Belum ada metode pembayaran manual yang aktif.
                </p>
                <p className="mt-1 text-[11px] text-[var(--text-muted)]">
                    Silakan hubungi Admin bioskop untuk informasi pembayaran.
                </p>
            </div>
        );
    }

    const isMethodAmountCopied = copiedKey === 'method-amount';
    const isAccountCopied =
        selectedMethod !== null && copiedKey === `method-${selectedMethod.id}`;

    return (
        <div className="space-y-3.5">
            <div className="flex flex-wrap items-center justify-between gap-2.5">
                <h2 className="font-display text-sm text-[var(--text-primary)]">
                    <span className="font-bold">1. Pilih</span>{' '}
                    <span className="font-normal text-[var(--text-secondary)]">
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
                    className="flex flex-wrap items-center gap-2"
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
                                    'inline-flex min-h-9 cursor-pointer items-center gap-2 rounded-[10px] border px-3.5 py-1.5 text-xs font-semibold focus-ring transition-all duration-150',
                                    isSelected
                                        ? 'border-[var(--accent-secondary-ink)] bg-[var(--accent-secondary-soft)] text-[var(--text-primary)] shadow-[var(--shadow-card)]'
                                        : 'border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[var(--text-secondary)] hover:border-[var(--border-control)] hover:text-[var(--text-primary)]',
                                )}
                            >
                                <span
                                    className={cn(
                                        'flex h-3.5 w-3.5 items-center justify-center rounded-full border',
                                        isSelected
                                            ? 'border-[var(--accent-secondary-ink)] bg-[var(--accent-secondary)]'
                                            : 'border-[var(--border-control)] bg-[var(--bg-surface)]',
                                    )}
                                    aria-hidden="true"
                                >
                                    {isSelected && (
                                        <span className="h-1.5 w-1.5 rounded-full bg-[var(--text-on-accent)]" />
                                    )}
                                </span>
                                <span>{method.name}</span>
                            </button>
                        );
                    })}
                </div>
            )}

            {/* Focused Selected Method Instruction Card */}
            {selectedMethod && (
                <div className="rounded-[16px] border border-[var(--status-info-border)] bg-[var(--bg-elevated)] p-4">
                    <div className="flex flex-wrap items-center justify-between gap-2.5">
                        <div className="flex flex-wrap items-center gap-2">
                            <span className="font-display text-sm font-bold text-[var(--text-primary)]">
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
                            className={cn(
                                'inline-flex min-h-8 cursor-pointer items-center gap-1.5 rounded-[8px] border px-2.5 py-1 text-[11px] font-semibold focus-ring transition-colors',
                                isMethodAmountCopied
                                    ? 'border-[var(--status-success-border)] bg-[var(--status-success-bg)] text-[var(--status-success-text)]'
                                    : 'border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--accent-secondary-ink)] hover:border-[var(--border-control)] hover:bg-[var(--bg-subtle)]',
                            )}
                        >
                            <CopyIcon copied={isMethodAmountCopied} />
                            <span className="font-mono tabular-nums">
                                {isMethodAmountCopied
                                    ? 'Nominal Tersalin!'
                                    : `Salin ${formatCurrency(totalAmount, currency)}`}
                            </span>
                        </button>
                    </div>

                    {selectedMethod.type === 'qris' ? (
                        <div className="mt-3 flex flex-wrap items-center gap-4 rounded-[12px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-3.5">
                            {selectedMethod.qr_code_url ? (
                                <button
                                    type="button"
                                    onClick={() => onPreviewQr(selectedMethod)}
                                    className="h-20 w-20 shrink-0 cursor-pointer overflow-hidden rounded-[12px] border border-[var(--border-subtle)] bg-white p-1.5 shadow-[var(--shadow-card)] focus-ring transition-transform hover:scale-105"
                                    aria-label={`Perbesar QRIS ${selectedMethod.name}`}
                                >
                                    <img
                                        src={selectedMethod.qr_code_url}
                                        alt={`QR Code ${selectedMethod.name}`}
                                        className="h-full w-full object-contain"
                                    />
                                </button>
                            ) : (
                                <div className="flex h-20 w-20 shrink-0 items-center justify-center rounded-[12px] border border-dashed border-[var(--border-control)] bg-[var(--bg-subtle)] text-[10px] font-medium text-[var(--text-muted)]">
                                    Tanpa QR
                                </div>
                            )}

                            <div className="min-w-0 flex-1 space-y-2">
                                <div>
                                    <p className="text-[11px] text-[var(--text-muted)]">
                                        Nama Merchant QRIS
                                    </p>
                                    <p className="truncate text-xs font-semibold text-[var(--text-primary)]">
                                        {selectedMethod.account_holder ??
                                            'QRIS Merchant'}
                                    </p>
                                </div>
                                {selectedMethod.qr_code_url && (
                                    <div className="flex flex-wrap items-center gap-2">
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
                                            href={selectedMethod.qr_code_url}
                                            download
                                            className="inline-flex h-9 items-center rounded-[10px] border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-3 text-xs font-medium text-[var(--text-primary)] focus-ring transition-colors hover:border-[var(--border-control)] hover:bg-[var(--bg-elevated)]"
                                        >
                                            Unduh QR
                                        </a>
                                    </div>
                                )}
                            </div>
                        </div>
                    ) : (
                        <div className="mt-3 flex flex-wrap items-center justify-between gap-3 rounded-[12px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-4 py-3">
                            <div className="min-w-0">
                                <p className="font-mono text-base leading-tight font-bold tracking-wide text-[var(--text-primary)] tabular-nums sm:text-lg">
                                    {selectedMethod.account_number ?? '-'}
                                </p>
                                {selectedMethod.account_holder && (
                                    <p className="mt-1 text-[11px] text-[var(--text-secondary)]">
                                        a.n.{' '}
                                        <span className="font-semibold text-[var(--text-primary)]">
                                            {selectedMethod.account_holder}
                                        </span>
                                    </p>
                                )}
                            </div>

                            {selectedMethod.account_number && (
                                <Button
                                    type="button"
                                    variant={
                                        isAccountCopied
                                            ? 'outline'
                                            : 'secondary'
                                    }
                                    size="sm"
                                    leftIcon={
                                        <CopyIcon copied={isAccountCopied} />
                                    }
                                    onClick={() =>
                                        onCopy(
                                            `method-${selectedMethod.id}`,
                                            selectedMethod.account_number ?? '',
                                        )
                                    }
                                    className={cn(
                                        isAccountCopied &&
                                            'border-[var(--status-success-border)] bg-[var(--status-success-bg)] text-[var(--status-success-text)]',
                                    )}
                                >
                                    {isAccountCopied
                                        ? 'Tersalin!'
                                        : 'Salin Nomor'}
                                </Button>
                            )}
                        </div>
                    )}

                    {selectedMethod.instructions && (
                        <p className="mt-2.5 text-[11px] leading-relaxed text-[var(--text-secondary)]">
                            {selectedMethod.instructions}
                        </p>
                    )}
                </div>
            )}

            {error && (
                <p className="text-xs font-medium text-[var(--status-danger-text)]">
                    {error}
                </p>
            )}
        </div>
    );
}
