import { Head, router } from '@inertiajs/react';
import { useMemo, useState } from 'react';
import {
    destroy,
    toggle,
} from '@/actions/App/Http/Controllers/Admin/PaymentMethodController';
import { AdminShell } from '@/components/admin/AdminShell';
import {
    PaymentMethodCard,
    PaymentMethodFormDrawer,
    type AdminPaymentMethodItem,
    type PaymentMethodsIndexProps,
} from '@/components/admin/payment-methods';
import { Badge, Button, Modal, Tabs, type TabItem } from '@/components/ui';
import type { PaymentMethodType } from '@/types';

type PaymentTabValue = 'all' | PaymentMethodType;

export default function PaymentMethodsIndex({
    paymentMethods,
    pendingVerificationsCount,
    typeOptions,
}: PaymentMethodsIndexProps) {
    const [activeFilter, setActiveFilter] = useState<PaymentTabValue>('all');
    const [drawerOpen, setDrawerOpen] = useState(false);
    const [editingMethod, setEditingMethod] =
        useState<AdminPaymentMethodItem | null>(null);
    const [deleteTarget, setDeleteTarget] =
        useState<AdminPaymentMethodItem | null>(null);
    const [previewQrMethod, setPreviewQrMethod] =
        useState<AdminPaymentMethodItem | null>(null);
    const [togglingId, setTogglingId] = useState<number | null>(null);
    const [deletingId, setDeletingId] = useState<number | null>(null);

    const filteredMethods = useMemo(() => {
        if (activeFilter === 'all') {
            return paymentMethods;
        }

        return paymentMethods.filter((method) => method.type === activeFilter);
    }, [activeFilter, paymentMethods]);

    const activeCount = useMemo(
        () => paymentMethods.filter((method) => method.is_active).length,
        [paymentMethods],
    );

    const tabItems = useMemo<TabItem<PaymentTabValue>[]>(
        () => [
            {
                value: 'all',
                label: 'Semua',
                count: paymentMethods.length,
            },
            ...typeOptions.map((option) => ({
                value: option.value,
                label: option.label,
                count: paymentMethods.filter(
                    (item) => item.type === option.value,
                ).length,
                badgeVariant:
                    option.value === 'qris'
                        ? ('red' as const)
                        : option.value === 'bank_transfer'
                          ? ('blue' as const)
                          : ('neutral' as const),
            })),
        ],
        [paymentMethods, typeOptions],
    );

    const openCreateDrawer = () => {
        setEditingMethod(null);
        setDrawerOpen(true);
    };

    const openEditDrawer = (method: AdminPaymentMethodItem) => {
        setEditingMethod(method);
        setDrawerOpen(true);
    };

    const handleToggleActive = (method: AdminPaymentMethodItem) => {
        setTogglingId(method.id);

        router.patch(
            toggle.url(method.id),
            {},
            {
                preserveScroll: true,
                onFinish: () => setTogglingId(null),
            },
        );
    };

    const handleConfirmDelete = () => {
        if (!deleteTarget) {
            return;
        }

        setDeletingId(deleteTarget.id);

        router.delete(destroy.url(deleteTarget.id), {
            preserveScroll: true,
            onFinish: () => {
                setDeletingId(null);
                setDeleteTarget(null);
            },
        });
    };

    return (
        <AdminShell
            title="Metode Pembayaran Manual"
            subtitle="Kelola rekening transfer bank, e-wallet, dan gambar QR Code (QRIS) yang tampil di halaman pembayaran pembeli."
            activeNav="payment-methods"
            fullHeight
            maxWidth="wide"
            pendingVerificationsCount={pendingVerificationsCount}
            actions={
                <Button
                    variant="primary"
                    size="sm"
                    onClick={openCreateDrawer}
                    leftIcon={
                        <svg
                            width="15"
                            height="15"
                            viewBox="0 0 24 24"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="2.2"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            aria-hidden="true"
                        >
                            <path d="M12 5v14M5 12h14" />
                        </svg>
                    }
                >
                    Tambah Metode
                </Button>
            }
            toolbar={
                <div className="flex flex-col gap-2.5 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between">
                    <Tabs
                        items={tabItems}
                        value={activeFilter}
                        onChange={setActiveFilter}
                        variant="segmented"
                        size="sm"
                        ariaLabel="Filter tipe metode pembayaran"
                    />

                    <div className="flex items-center gap-2">
                        <Badge
                            variant="success"
                            className="font-mono tabular-nums"
                        >
                            {activeCount} Aktif
                        </Badge>
                        <Badge
                            variant="muted"
                            className="font-mono tabular-nums"
                        >
                            {paymentMethods.length - activeCount} Nonaktif
                        </Badge>
                    </div>
                </div>
            }
        >
            <Head title="Metode Pembayaran Manual" />

            <div className="scrollbar-thin min-h-0 flex-1 overflow-y-auto pr-0.5">
                {filteredMethods.length === 0 ? (
                    <div className="flex h-full min-h-[260px] flex-col items-center justify-center rounded-[20px] border border-dashed border-[var(--border-control)] bg-[var(--bg-surface)] p-10 text-center">
                        <p className="font-display text-sm font-bold text-[var(--text-primary)]">
                            Belum ada metode pembayaran pada kategori ini
                        </p>
                        <p className="mt-1 max-w-sm text-xs leading-relaxed text-[var(--text-muted)]">
                            Tambahkan rekening bank, e-wallet, atau gambar QRIS
                            agar pembeli bisa mengirim bukti pembayaran.
                        </p>
                        <Button
                            variant="primary"
                            size="sm"
                            className="mt-4"
                            onClick={openCreateDrawer}
                        >
                            + Tambah Metode Pertama
                        </Button>
                    </div>
                ) : (
                    <div className="grid grid-cols-1 gap-3.5 md:grid-cols-2 xl:grid-cols-3">
                        {filteredMethods.map((method) => (
                            <PaymentMethodCard
                                key={method.id}
                                method={method}
                                isToggling={togglingId === method.id}
                                onToggleActive={handleToggleActive}
                                onEdit={openEditDrawer}
                                onDelete={setDeleteTarget}
                                onPreviewQr={setPreviewQrMethod}
                            />
                        ))}
                    </div>
                )}
            </div>

            <PaymentMethodFormDrawer
                open={drawerOpen}
                onClose={() => setDrawerOpen(false)}
                editingMethod={editingMethod}
                typeOptions={typeOptions}
                nextSortOrder={paymentMethods.length + 1}
            />

            <Modal
                open={previewQrMethod !== null}
                onClose={() => setPreviewQrMethod(null)}
                size="sm"
                title={previewQrMethod?.name ?? 'Pratinjau QR Code'}
                description={
                    previewQrMethod?.account_holder ??
                    'Pindai QR Code berikut untuk pembayaran manual'
                }
                footer={
                    <Button
                        variant="secondary"
                        size="sm"
                        onClick={() => setPreviewQrMethod(null)}
                    >
                        Tutup
                    </Button>
                }
            >
                {previewQrMethod?.qr_code_url && (
                    <div className="flex flex-col items-center gap-3 rounded-[16px] border border-[var(--border-subtle)] bg-[var(--bg-seatmap)] p-6">
                        <div className="w-full max-w-[260px] rounded-[16px] border border-[var(--border-control)] bg-white p-4 shadow-[var(--shadow-card)]">
                            <img
                                src={previewQrMethod.qr_code_url}
                                alt={`QR Code ${previewQrMethod.name}`}
                                className="max-h-72 w-full object-contain"
                            />
                        </div>
                        <p className="text-center text-[11px] text-[var(--text-muted)]">
                            Bantalan putih kontras tinggi menjaga akurasi
                            pemindaian di Dark &amp; Light Mode.
                        </p>
                    </div>
                )}
            </Modal>

            <Modal
                open={deleteTarget !== null}
                onClose={() => deletingId === null && setDeleteTarget(null)}
                size="sm"
                title="Hapus Metode Pembayaran?"
                description={
                    deleteTarget
                        ? `Metode "${deleteTarget.name}" akan dihapus permanen beserta gambar QR jika ada.`
                        : undefined
                }
                footer={
                    <>
                        <Button
                            variant="outline"
                            size="sm"
                            onClick={() => setDeleteTarget(null)}
                            disabled={deletingId !== null}
                        >
                            Batal
                        </Button>
                        <Button
                            variant="primary"
                            size="sm"
                            isLoading={deletingId !== null}
                            onClick={handleConfirmDelete}
                        >
                            Ya, Hapus
                        </Button>
                    </>
                }
            >
                <p className="text-xs leading-5 text-[var(--text-secondary)]">
                    Pastikan metode ini tidak lagi dibutuhkan. Jika suatu saat
                    masih ingin disimpan untuk referensi, sebaiknya gunakan
                    tombol Nonaktifkan.
                </p>
            </Modal>
        </AdminShell>
    );
}
