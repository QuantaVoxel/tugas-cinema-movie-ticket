import { Head, router, useForm } from '@inertiajs/react';
import { useMemo, useState, type FormEvent } from 'react';
import {
    destroy,
    store,
    toggle,
    update,
} from '@/actions/App/Http/Controllers/Admin/PaymentMethodController';
import { AdminShell } from '@/components/admin/AdminShell';
import {
    Badge,
    Button,
    Card,
    CardContent,
    CardDescription,
    CardHeader,
    CardTitle,
    FileUploader,
    Input,
    Modal,
    Textarea,
} from '@/components/ui';
import { cn } from '@/lib/utils';
import type { PaymentMethod, PaymentMethodType } from '@/types';

interface AdminPaymentMethodItem extends PaymentMethod {
    type_label: string;
    payments_count: number;
    can_delete: boolean;
}

interface TypeOption {
    value: PaymentMethodType;
    label: string;
}

interface PaymentMethodsIndexProps {
    paymentMethods: AdminPaymentMethodItem[];
    pendingVerificationsCount: number;
    typeOptions: TypeOption[];
}

interface PaymentMethodFormData {
    name: string;
    type: PaymentMethodType;
    account_number: string;
    account_holder: string;
    qr_code: File | null;
    instructions: string;
    is_active: boolean;
    sort_order: string;
}

const INITIAL_FORM: PaymentMethodFormData = {
    name: '',
    type: 'bank_transfer',
    account_number: '',
    account_holder: '',
    qr_code: null,
    instructions: '',
    is_active: true,
    sort_order: '0',
};

const TYPE_BADGE_VARIANT: Record<
    PaymentMethodType,
    'blue' | 'neutral' | 'red'
> = {
    bank_transfer: 'blue',
    ewallet: 'neutral',
    qris: 'red',
};

export default function PaymentMethodsIndex({
    paymentMethods,
    pendingVerificationsCount,
    typeOptions,
}: PaymentMethodsIndexProps) {
    const [activeFilter, setActiveFilter] = useState<'all' | PaymentMethodType>(
        'all',
    );
    const [formModalOpen, setFormModalOpen] = useState(false);
    const [editingMethod, setEditingMethod] =
        useState<AdminPaymentMethodItem | null>(null);
    const [deleteTarget, setDeleteTarget] =
        useState<AdminPaymentMethodItem | null>(null);
    const [previewQrMethod, setPreviewQrMethod] =
        useState<AdminPaymentMethodItem | null>(null);
    const [togglingId, setTogglingId] = useState<number | null>(null);
    const [deletingId, setDeletingId] = useState<number | null>(null);

    const form = useForm<PaymentMethodFormData>(INITIAL_FORM);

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

    const openCreateModal = () => {
        setEditingMethod(null);
        form.setData({
            ...INITIAL_FORM,
            sort_order: String(paymentMethods.length + 1),
        });
        form.clearErrors();
        setFormModalOpen(true);
    };

    const openEditModal = (method: AdminPaymentMethodItem) => {
        setEditingMethod(method);
        form.setData({
            name: method.name,
            type: method.type,
            account_number: method.account_number ?? '',
            account_holder: method.account_holder ?? '',
            qr_code: null,
            instructions: method.instructions ?? '',
            is_active: method.is_active,
            sort_order: String(method.sort_order),
        });
        form.clearErrors();
        setFormModalOpen(true);
    };

    const closeFormModal = () => {
        setFormModalOpen(false);
        setEditingMethod(null);
        form.clearErrors();
    };

    const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();

        const targetUrl = editingMethod
            ? update.form.put(editingMethod.id).action
            : store.url();

        form.post(targetUrl, {
            forceFormData: true,
            preserveScroll: true,
            onSuccess: () => {
                closeFormModal();
            },
        });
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

    const isQris = form.data.type === 'qris';

    return (
        <AdminShell
            title="Metode Pembayaran Manual"
            subtitle="Kelola rekening transfer bank, e-wallet, dan gambar QR Code (QRIS) yang tampil di halaman pembayaran pembeli."
            activeNav="payment-methods"
            pendingVerificationsCount={pendingVerificationsCount}
            actions={
                <Button
                    variant="primary"
                    size="sm"
                    onClick={openCreateModal}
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
        >
            <Head title="Metode Pembayaran Manual" />

            {/* Filter & Ringkasan Status */}
            <div className="flex flex-wrap items-center justify-between gap-3">
                <div
                    role="tablist"
                    aria-label="Filter tipe metode pembayaran"
                    className="flex flex-wrap items-center gap-2"
                >
                    <button
                        type="button"
                        role="tab"
                        aria-selected={activeFilter === 'all'}
                        onClick={() => setActiveFilter('all')}
                        className={cn(
                            'cursor-pointer rounded-[12px] px-3.5 py-2 text-xs font-semibold transition-colors',
                            activeFilter === 'all'
                                ? 'bg-[#23262D] text-white'
                                : 'bg-white text-[#6B7078] hover:bg-[#F3F4F6] hover:text-[#23262D]',
                        )}
                    >
                        Semua ({paymentMethods.length})
                    </button>
                    {typeOptions.map((option) => {
                        const count = paymentMethods.filter(
                            (item) => item.type === option.value,
                        ).length;
                        const isSelected = activeFilter === option.value;

                        return (
                            <button
                                key={option.value}
                                type="button"
                                role="tab"
                                aria-selected={isSelected}
                                onClick={() => setActiveFilter(option.value)}
                                className={cn(
                                    'cursor-pointer rounded-[12px] px-3.5 py-2 text-xs font-semibold transition-colors',
                                    isSelected
                                        ? 'bg-[#6DBFE6] text-white'
                                        : 'bg-white text-[#6B7078] hover:bg-[#F3F4F6] hover:text-[#23262D]',
                                )}
                            >
                                {option.label} ({count})
                            </button>
                        );
                    })}
                </div>

                <div className="flex items-center gap-2">
                    <Badge variant="success">{activeCount} Aktif</Badge>
                    <Badge variant="muted">
                        {paymentMethods.length - activeCount} Nonaktif
                    </Badge>
                </div>
            </div>

            {/* Daftar Metode Pembayaran */}
            {filteredMethods.length === 0 ? (
                <Card>
                    <CardContent className="py-12 text-center">
                        <p className="text-sm font-bold text-[#23262D]">
                            Belum ada metode pembayaran pada kategori ini
                        </p>
                        <p className="mt-1 text-xs text-[#8A8F98]">
                            Tambahkan rekening bank, e-wallet, atau gambar QRIS
                            agar pembeli bisa mengirim bukti pembayaran.
                        </p>
                        <div className="mt-5">
                            <Button
                                variant="primary"
                                size="sm"
                                onClick={openCreateModal}
                            >
                                Tambah Metode Pertama
                            </Button>
                        </div>
                    </CardContent>
                </Card>
            ) : (
                <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                    {filteredMethods.map((method) => (
                        <Card
                            key={method.id}
                            className={cn(
                                'flex flex-col justify-between',
                                !method.is_active && 'opacity-75',
                            )}
                        >
                            <div>
                                <CardHeader className="pb-3">
                                    <div className="min-w-0 space-y-1.5">
                                        <div className="flex flex-wrap items-center gap-2">
                                            <Badge
                                                variant={
                                                    TYPE_BADGE_VARIANT[
                                                        method.type
                                                    ]
                                                }
                                            >
                                                {method.type_label}
                                            </Badge>
                                            <Badge
                                                variant={
                                                    method.is_active
                                                        ? 'success'
                                                        : 'muted'
                                                }
                                            >
                                                {method.is_active
                                                    ? 'Aktif'
                                                    : 'Nonaktif'}
                                            </Badge>
                                            <span className="text-[11px] font-medium text-[#8A8F98]">
                                                Urutan #{method.sort_order}
                                            </span>
                                        </div>
                                        <CardTitle className="truncate text-base">
                                            {method.name}
                                        </CardTitle>
                                    </div>
                                </CardHeader>

                                <CardContent className="space-y-3 pb-4">
                                    {method.type === 'qris' ? (
                                        <div className="flex items-center gap-4 rounded-[14px] bg-[#F8F8F9] p-3">
                                            {method.qr_code_url ? (
                                                <button
                                                    type="button"
                                                    onClick={() =>
                                                        setPreviewQrMethod(
                                                            method,
                                                        )
                                                    }
                                                    className="group relative h-20 w-20 shrink-0 cursor-pointer overflow-hidden rounded-[12px] border border-[#E6E8EB] bg-white p-1 transition-transform hover:scale-[1.03]"
                                                    aria-label={`Perbesar QR Code ${method.name}`}
                                                >
                                                    <img
                                                        src={method.qr_code_url}
                                                        alt={`QR Code ${method.name}`}
                                                        className="h-full w-full rounded-[8px] object-contain"
                                                    />
                                                </button>
                                            ) : (
                                                <div className="flex h-20 w-20 shrink-0 items-center justify-center rounded-[12px] border border-dashed border-[#D5D8DD] bg-white text-[11px] text-[#8A8F98]">
                                                    Tanpa QR
                                                </div>
                                            )}
                                            <div className="min-w-0 flex-1 space-y-1">
                                                <p className="text-xs font-semibold text-[#23262D]">
                                                    {method.account_holder ??
                                                        'QRIS Merchant'}
                                                </p>
                                                <p className="text-[11px] text-[#8A8F98]">
                                                    Klik gambar QR untuk
                                                    pratinjau ukuran penuh.
                                                </p>
                                            </div>
                                        </div>
                                    ) : (
                                        <div className="rounded-[14px] bg-[#F8F8F9] px-4 py-3">
                                            <p className="text-[11px] font-medium text-[#8A8F98]">
                                                {method.type === 'bank_transfer'
                                                    ? 'Nomor Rekening'
                                                    : 'Nomor / ID E-Wallet'}
                                            </p>
                                            <p className="mt-0.5 font-mono text-sm font-bold tracking-wide text-[#23262D]">
                                                {method.account_number ?? '-'}
                                            </p>
                                            {method.account_holder && (
                                                <p className="mt-1 text-xs text-[#6B7078]">
                                                    a.n. {method.account_holder}
                                                </p>
                                            )}
                                        </div>
                                    )}

                                    {method.instructions && (
                                        <CardDescription className="line-clamp-2 text-xs text-[#6B7078]">
                                            {method.instructions}
                                        </CardDescription>
                                    )}

                                    {method.payments_count > 0 && (
                                        <p className="text-[11px] text-[#8A8F98]">
                                            Digunakan pada{' '}
                                            <span className="font-semibold text-[#23262D]">
                                                {method.payments_count}
                                            </span>{' '}
                                            transaksi (tidak dapat dihapus agar
                                            riwayat &amp; snapshot tetap utuh).
                                        </p>
                                    )}
                                </CardContent>
                            </div>

                            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#EEF0F2] px-6 py-3.5">
                                <Button
                                    variant={
                                        method.is_active ? 'outline' : 'accent'
                                    }
                                    size="sm"
                                    isLoading={togglingId === method.id}
                                    onClick={() => handleToggleActive(method)}
                                >
                                    {method.is_active
                                        ? 'Nonaktifkan'
                                        : 'Aktifkan'}
                                </Button>

                                <div className="flex items-center gap-2">
                                    <Button
                                        variant="secondary"
                                        size="sm"
                                        onClick={() => openEditModal(method)}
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
                                        onClick={() => setDeleteTarget(method)}
                                        className={cn(
                                            method.can_delete &&
                                                'text-[#C42D1E] hover:bg-[#FFF5F4] hover:text-[#B83225]',
                                        )}
                                    >
                                        Hapus
                                    </Button>
                                </div>
                            </div>
                        </Card>
                    ))}
                </div>
            )}

            {/* Modal Tambah / Edit Metode Pembayaran */}
            <Modal
                open={formModalOpen}
                onClose={closeFormModal}
                size="lg"
                title={
                    editingMethod
                        ? `Edit Metode: ${editingMethod.name}`
                        : 'Tambah Metode Pembayaran Manual'
                }
                description="Pilih tipe kanal pembayaran dan lengkapi informasi yang ditampilkan saat pembeli melakukan pembayaran manual."
            >
                <form onSubmit={handleSubmit} className="space-y-4">
                    <div className="space-y-1.5">
                        <span className="block text-xs font-medium text-[#23262D]">
                            Tipe Metode Pembayaran
                        </span>
                        <div className="grid grid-cols-3 gap-2">
                            {typeOptions.map((option) => {
                                const selected =
                                    form.data.type === option.value;

                                return (
                                    <button
                                        key={option.value}
                                        type="button"
                                        onClick={() => {
                                            form.setData('type', option.value);
                                            form.clearErrors(
                                                'account_number',
                                                'account_holder',
                                                'qr_code',
                                            );
                                        }}
                                        className={cn(
                                            'cursor-pointer rounded-[12px] border px-3 py-2.5 text-xs font-semibold transition-all',
                                            selected
                                                ? 'border-[#6DBFE6] bg-[#6DBFE6]/14 text-[#1D7FA8]'
                                                : 'border-[#E6E8EB] bg-white text-[#6B7078] hover:border-[#D5D8DD] hover:text-[#23262D]',
                                        )}
                                    >
                                        {option.label}
                                    </button>
                                );
                            })}
                        </div>
                        {form.errors.type && (
                            <p className="text-xs font-medium text-[#B83225]">
                                {form.errors.type}
                            </p>
                        )}
                    </div>

                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                        <Input
                            label="Nama Metode / Kanal"
                            placeholder={
                                isQris
                                    ? 'Contoh: QRIS Cinema'
                                    : form.data.type === 'ewallet'
                                      ? 'Contoh: GoPay Official'
                                      : 'Contoh: Bank BCA'
                            }
                            value={form.data.name}
                            onChange={(e) =>
                                form.setData('name', e.target.value)
                            }
                            error={form.errors.name}
                            containerClassName="sm:col-span-2"
                            required
                        />

                        <Input
                            label="Urutan Tampil"
                            type="number"
                            min={0}
                            max={65535}
                            value={form.data.sort_order}
                            onChange={(e) =>
                                form.setData('sort_order', e.target.value)
                            }
                            error={form.errors.sort_order}
                            required
                        />
                    </div>

                    {!isQris ? (
                        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                            <Input
                                label={
                                    form.data.type === 'bank_transfer'
                                        ? 'Nomor Rekening'
                                        : 'Nomor / ID E-Wallet'
                                }
                                placeholder={
                                    form.data.type === 'bank_transfer'
                                        ? '8830192837'
                                        : '081299887766'
                                }
                                value={form.data.account_number}
                                onChange={(e) =>
                                    form.setData(
                                        'account_number',
                                        e.target.value,
                                    )
                                }
                                error={form.errors.account_number}
                                required
                            />
                            <Input
                                label="Nama Pemilik Rekening / Akun"
                                placeholder="PT Cinema Ticket Nusantara"
                                value={form.data.account_holder}
                                onChange={(e) =>
                                    form.setData(
                                        'account_holder',
                                        e.target.value,
                                    )
                                }
                                error={form.errors.account_holder}
                                required
                            />
                        </div>
                    ) : (
                        <div className="space-y-4">
                            <Input
                                label="Nama Merchant QRIS (Opsional)"
                                placeholder="Cinema Ticket Nusantara"
                                value={form.data.account_holder}
                                onChange={(e) =>
                                    form.setData(
                                        'account_holder',
                                        e.target.value,
                                    )
                                }
                                error={form.errors.account_holder}
                            />

                            <FileUploader
                                label="Gambar QR Code (JPEG, PNG, WebP — maks. 2 MB)"
                                accept="image/jpeg,image/png,image/webp"
                                maxSizeMb={2}
                                value={form.data.qr_code}
                                existingPreviewUrl={
                                    editingMethod?.type === 'qris'
                                        ? editingMethod.qr_code_url
                                        : null
                                }
                                onChange={(file) =>
                                    form.setData('qr_code', file)
                                }
                                error={form.errors.qr_code}
                                hint={
                                    editingMethod?.qr_code_url
                                        ? 'Biarkan kosong jika tidak ingin mengganti gambar QR yang sudah tersimpan.'
                                        : 'Unggah gambar QRIS yang jelas agar mudah dipindai pembeli.'
                                }
                            />
                        </div>
                    )}

                    <Textarea
                        label="Instruksi Pembayaran (Opsional)"
                        placeholder="Contoh: Transfer tepat sesuai total tagihan, lalu unggah bukti transfer sebelum waktu hold berakhir."
                        value={form.data.instructions}
                        onChange={(e) =>
                            form.setData('instructions', e.target.value)
                        }
                        error={form.errors.instructions}
                    />

                    <label className="flex cursor-pointer items-center justify-between rounded-[14px] border border-[#EEF0F2] bg-[#F8F8F9] px-4 py-3">
                        <div>
                            <p className="text-xs font-semibold text-[#23262D]">
                                Aktifkan metode pembayaran ini
                            </p>
                            <p className="text-[11px] text-[#8A8F98]">
                                Hanya metode berstatus aktif yang ditampilkan ke
                                pembeli saat checkout.
                            </p>
                        </div>
                        <input
                            type="checkbox"
                            checked={form.data.is_active}
                            onChange={(e) =>
                                form.setData('is_active', e.target.checked)
                            }
                            className="h-4 w-4 rounded accent-[#E8402F]"
                        />
                    </label>

                    <div className="flex items-center justify-end gap-3 border-t border-[#EEF0F2] pt-4">
                        <Button
                            variant="outline"
                            size="sm"
                            onClick={closeFormModal}
                            disabled={form.processing}
                        >
                            Batal
                        </Button>
                        <Button
                            type="submit"
                            variant="primary"
                            size="sm"
                            isLoading={form.processing}
                        >
                            {editingMethod
                                ? 'Simpan Perubahan'
                                : 'Simpan Metode'}
                        </Button>
                    </div>
                </form>
            </Modal>

            {/* Modal Pratinjau QR Code */}
            <Modal
                open={previewQrMethod !== null}
                onClose={() => setPreviewQrMethod(null)}
                size="sm"
                title={previewQrMethod?.name ?? 'Pratinjau QR Code'}
                description={
                    previewQrMethod?.account_holder ??
                    'Pindai QR Code berikut untuk pembayaran manual'
                }
            >
                {previewQrMethod?.qr_code_url && (
                    <div className="flex flex-col items-center gap-3 rounded-[16px] bg-[#F8F8F9] p-6">
                        <img
                            src={previewQrMethod.qr_code_url}
                            alt={`QR Code ${previewQrMethod.name}`}
                            className="max-h-72 w-full rounded-[12px] bg-white object-contain p-3 shadow-[0_6px_18px_rgba(30,40,60,0.06)]"
                        />
                    </div>
                )}
            </Modal>

            {/* Modal Konfirmasi Hapus */}
            <Modal
                open={deleteTarget !== null}
                onClose={() => setDeleteTarget(null)}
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
                <p className="text-xs leading-5 text-[#6B7078]">
                    Pastikan metode ini tidak lagi dibutuhkan. Jika suatu saat
                    masih ingin disimpan untuk referensi, sebaiknya gunakan
                    tombol Nonaktifkan.
                </p>
            </Modal>
        </AdminShell>
    );
}
