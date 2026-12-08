import { Badge, Button } from '@/components/ui';
import { cn } from '@/lib/utils';
import { TYPE_BADGE_VARIANT, type AdminPaymentMethodItem } from './types';

export interface PaymentMethodCardProps {
    method: AdminPaymentMethodItem;
    isToggling: boolean;
    onToggleActive: (method: AdminPaymentMethodItem) => void;
    onEdit: (method: AdminPaymentMethodItem) => void;
    onDelete: (method: AdminPaymentMethodItem) => void;
    onPreviewQr: (method: AdminPaymentMethodItem) => void;
}

export function PaymentMethodCard({
    method,
    isToggling,
    onToggleActive,
    onEdit,
    onDelete,
    onPreviewQr,
}: PaymentMethodCardProps) {
    return (
        <article
            className={cn(
                'flex flex-col justify-between overflow-hidden rounded-[20px] border bg-[var(--bg-surface)] shadow-[var(--shadow-card)] transition-colors',
                method.is_active
                    ? 'border-[var(--border-subtle)] hover:border-[var(--border-control)]'
                    : 'border-[var(--border-subtle)] bg-[var(--bg-surface)]/80 opacity-85 hover:border-[var(--border-control)]',
            )}
        >
            <div className="space-y-3.5 p-4">
                <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0 space-y-1.5">
                        <div className="flex flex-wrap items-center gap-1.5">
                            <Badge variant={TYPE_BADGE_VARIANT[method.type]}>
                                {method.type_label}
                            </Badge>
                            <Badge
                                variant={method.is_active ? 'success' : 'muted'}
                            >
                                {method.is_active ? 'Aktif' : 'Nonaktif'}
                            </Badge>
                        </div>
                        <h3 className="truncate font-display text-sm font-bold text-[var(--text-primary)]">
                            {method.name}
                        </h3>
                    </div>
                    <span className="shrink-0 rounded-[8px] border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-2 py-1 font-mono text-[10px] font-semibold text-[var(--text-secondary)] tabular-nums">
                        #{method.sort_order}
                    </span>
                </div>

                {method.type === 'qris' ? (
                    <div className="flex items-center gap-3 rounded-[14px] border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-3">
                        {method.qr_code_url ? (
                            <button
                                type="button"
                                onClick={() => onPreviewQr(method)}
                                className="h-16 w-16 shrink-0 cursor-pointer overflow-hidden rounded-[12px] border border-[var(--border-control)] bg-white p-1.5 shadow-[var(--shadow-card)] focus-ring transition-transform hover:scale-[1.03]"
                                aria-label={`Perbesar QR Code ${method.name}`}
                            >
                                <img
                                    src={method.qr_code_url}
                                    alt={`QR Code ${method.name}`}
                                    className="h-full w-full rounded-[6px] object-contain"
                                />
                            </button>
                        ) : (
                            <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-[12px] border border-dashed border-[var(--border-control)] bg-[var(--bg-subtle)] px-1 text-center text-[10px] font-medium text-[var(--text-muted)]">
                                Tanpa QR
                            </div>
                        )}
                        <div className="min-w-0 flex-1 space-y-1">
                            <p className="truncate text-xs font-semibold text-[var(--text-primary)]">
                                {method.account_holder ?? 'QRIS Merchant'}
                            </p>
                            <p className="text-[11px] text-[var(--text-muted)]">
                                {method.qr_code_url
                                    ? 'Latar kontras tinggi · klik QR untuk perbesar'
                                    : 'Belum ada gambar QRIS terunggah'}
                            </p>
                        </div>
                    </div>
                ) : (
                    <div className="rounded-[14px] border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3.5 py-2.5">
                        <p className="text-[10px] font-medium text-[var(--text-muted)]">
                            {method.type === 'bank_transfer'
                                ? 'Nomor Rekening'
                                : 'Nomor / ID E-Wallet'}
                        </p>
                        <p className="mt-0.5 truncate font-mono text-sm font-bold tracking-wide text-[var(--text-primary)] tabular-nums">
                            {method.account_number ?? '-'}
                        </p>
                        {method.account_holder && (
                            <p className="mt-0.5 truncate text-[11px] text-[var(--text-secondary)]">
                                a.n. {method.account_holder}
                            </p>
                        )}
                    </div>
                )}

                {method.instructions && (
                    <p className="line-clamp-2 text-xs leading-relaxed text-[var(--text-secondary)]">
                        {method.instructions}
                    </p>
                )}

                {method.payments_count > 0 && (
                    <p className="text-[11px] text-[var(--text-muted)]">
                        Dipakai{' '}
                        <strong className="font-mono font-semibold text-[var(--text-primary)] tabular-nums">
                            {method.payments_count}
                        </strong>{' '}
                        transaksi (terkunci dari hapus)
                    </p>
                )}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--border-subtle)] bg-[var(--bg-elevated)]/70 px-4 py-3">
                <Button
                    variant={method.is_active ? 'outline' : 'accent'}
                    size="sm"
                    isLoading={isToggling}
                    onClick={() => onToggleActive(method)}
                >
                    {method.is_active ? 'Nonaktifkan' : 'Aktifkan'}
                </Button>

                <div className="flex items-center gap-1.5">
                    <Button
                        variant="secondary"
                        size="sm"
                        onClick={() => onEdit(method)}
                    >
                        Edit
                    </Button>
                    <Button
                        variant="ghost"
                        size="sm"
                        disabled={!method.can_delete}
                        title={
                            method.can_delete
                                ? 'Hapus metode pembayaran'
                                : 'Metode yang sudah dipakai transaksi tidak dapat dihapus'
                        }
                        onClick={() => onDelete(method)}
                        className={cn(
                            method.can_delete &&
                                'text-[var(--status-danger-text)] hover:bg-[var(--status-danger-bg)] hover:text-[var(--status-danger-text)]',
                        )}
                    >
                        Hapus
                    </Button>
                </div>
            </div>
        </article>
    );
}
