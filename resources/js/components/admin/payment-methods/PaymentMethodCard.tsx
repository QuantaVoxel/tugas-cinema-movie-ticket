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
                'flex flex-col justify-between overflow-hidden rounded-[18px] border border-[#EEF0F2] bg-white shadow-[0_4px_14px_rgba(30,40,60,0.04)] transition-colors hover:border-[#D5D8DD]',
                !method.is_active && 'opacity-75',
            )}
        >
            <div className="space-y-3 p-4">
                <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0 space-y-1">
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
                        <h3 className="truncate text-sm font-bold text-[#23262D]">
                            {method.name}
                        </h3>
                    </div>
                    <span className="shrink-0 rounded-[8px] bg-[#F3F4F6] px-2 py-1 text-[10px] font-semibold text-[#6B7078]">
                        #{method.sort_order}
                    </span>
                </div>

                {method.type === 'qris' ? (
                    <div className="flex items-center gap-3 rounded-[12px] bg-[#F8F8F9] p-2.5">
                        {method.qr_code_url ? (
                            <button
                                type="button"
                                onClick={() => onPreviewQr(method)}
                                className="h-14 w-14 shrink-0 cursor-pointer overflow-hidden rounded-[10px] border border-[#E6E8EB] bg-white p-1 transition-transform hover:scale-[1.03]"
                                aria-label={`Perbesar QR Code ${method.name}`}
                            >
                                <img
                                    src={method.qr_code_url}
                                    alt={`QR Code ${method.name}`}
                                    className="h-full w-full rounded-[6px] object-contain"
                                />
                            </button>
                        ) : (
                            <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-[10px] border border-dashed border-[#D5D8DD] bg-white text-[10px] text-[#8A8F98]">
                                Tanpa QR
                            </div>
                        )}
                        <div className="min-w-0 flex-1">
                            <p className="truncate text-xs font-semibold text-[#23262D]">
                                {method.account_holder ?? 'QRIS Merchant'}
                            </p>
                            <p className="mt-0.5 text-[11px] text-[#8A8F98]">
                                Klik QR untuk pratinjau penuh
                            </p>
                        </div>
                    </div>
                ) : (
                    <div className="rounded-[12px] bg-[#F8F8F9] px-3 py-2.5">
                        <p className="text-[10px] font-medium text-[#8A8F98]">
                            {method.type === 'bank_transfer'
                                ? 'Nomor Rekening'
                                : 'Nomor / ID E-Wallet'}
                        </p>
                        <p className="mt-0.5 truncate font-mono text-xs font-bold tracking-wide text-[#23262D]">
                            {method.account_number ?? '-'}
                        </p>
                        {method.account_holder && (
                            <p className="mt-0.5 truncate text-[11px] text-[#6B7078]">
                                a.n. {method.account_holder}
                            </p>
                        )}
                    </div>
                )}

                {method.instructions && (
                    <p className="line-clamp-2 text-[11px] leading-4 text-[#6B7078]">
                        {method.instructions}
                    </p>
                )}

                {method.payments_count > 0 && (
                    <p className="text-[11px] text-[#8A8F98]">
                        Dipakai{' '}
                        <strong className="text-[#23262D]">
                            {method.payments_count}
                        </strong>{' '}
                        transaksi (terkunci dari hapus)
                    </p>
                )}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#EEF0F2] bg-[#F8F8F9]/60 px-4 py-2.5">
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
                                'text-[#C42D1E] hover:bg-[#FFF5F4] hover:text-[#B83225]',
                        )}
                    >
                        Hapus
                    </Button>
                </div>
            </div>
        </article>
    );
}
