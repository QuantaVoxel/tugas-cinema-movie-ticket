import { useForm } from '@inertiajs/react';
import { useEffect, type FormEvent } from 'react';
import {
    store,
    update,
} from '@/actions/App/Http/Controllers/Admin/PaymentMethodController';
import { Button, Drawer, FileUploader, Input, Textarea } from '@/components/ui';
import { cn } from '@/lib/utils';
import {
    INITIAL_PAYMENT_METHOD_FORM,
    type AdminPaymentMethodItem,
    type PaymentMethodFormData,
    type TypeOption,
} from './types';

export interface PaymentMethodFormDrawerProps {
    open: boolean;
    onClose: () => void;
    editingMethod: AdminPaymentMethodItem | null;
    typeOptions: TypeOption[];
    nextSortOrder: number;
}

export function PaymentMethodFormDrawer({
    open,
    onClose,
    editingMethod,
    typeOptions,
    nextSortOrder,
}: PaymentMethodFormDrawerProps) {
    const form = useForm<PaymentMethodFormData>(INITIAL_PAYMENT_METHOD_FORM);

    useEffect(() => {
        if (!open) {
            return;
        }

        form.clearErrors();

        if (editingMethod) {
            form.setData({
                name: editingMethod.name,
                type: editingMethod.type,
                account_number: editingMethod.account_number ?? '',
                account_holder: editingMethod.account_holder ?? '',
                qr_code: null,
                instructions: editingMethod.instructions ?? '',
                is_active: editingMethod.is_active,
                sort_order: String(editingMethod.sort_order),
            });
        } else {
            form.setData({
                ...INITIAL_PAYMENT_METHOD_FORM,
                sort_order: String(nextSortOrder),
            });
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [open, editingMethod?.id, nextSortOrder]);

    const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();

        const targetUrl = editingMethod
            ? update.form.put(editingMethod.id).action
            : store.url();

        form.post(targetUrl, {
            forceFormData: true,
            preserveScroll: true,
            onSuccess: () => {
                onClose();
            },
        });
    };

    const isQris = form.data.type === 'qris';
    const formId = 'admin-payment-method-form';

    return (
        <Drawer
            open={open}
            onClose={onClose}
            size="lg"
            title={
                editingMethod
                    ? `Edit Metode: ${editingMethod.name}`
                    : 'Tambah Metode Pembayaran Manual'
            }
            description="Pilih tipe kanal pembayaran dan lengkapi informasi yang ditampilkan saat pembeli melakukan pembayaran manual."
            footer={
                <>
                    <Button
                        variant="outline"
                        size="sm"
                        onClick={onClose}
                        disabled={form.processing}
                    >
                        Batal
                    </Button>
                    <Button
                        type="submit"
                        form={formId}
                        variant="primary"
                        size="sm"
                        isLoading={form.processing}
                    >
                        {editingMethod ? 'Simpan Perubahan' : 'Simpan Metode'}
                    </Button>
                </>
            }
        >
            <form id={formId} onSubmit={handleSubmit} className="space-y-4">
                <div className="space-y-1.5">
                    <span className="block text-xs font-medium text-[#23262D]">
                        Tipe Metode Pembayaran
                    </span>
                    <div className="grid grid-cols-3 gap-2">
                        {typeOptions.map((option) => {
                            const selected = form.data.type === option.value;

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
                        onChange={(event) =>
                            form.setData('name', event.target.value)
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
                        onChange={(event) =>
                            form.setData('sort_order', event.target.value)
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
                            onChange={(event) =>
                                form.setData(
                                    'account_number',
                                    event.target.value,
                                )
                            }
                            error={form.errors.account_number}
                            required
                        />
                        <Input
                            label="Nama Pemilik Rekening / Akun"
                            placeholder="PT Cinema Ticket Nusantara"
                            value={form.data.account_holder}
                            onChange={(event) =>
                                form.setData(
                                    'account_holder',
                                    event.target.value,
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
                            onChange={(event) =>
                                form.setData(
                                    'account_holder',
                                    event.target.value,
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
                            onChange={(file) => form.setData('qr_code', file)}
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
                    onChange={(event) =>
                        form.setData('instructions', event.target.value)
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
                        onChange={(event) =>
                            form.setData('is_active', event.target.checked)
                        }
                        className="h-4 w-4 rounded accent-[#E8402F]"
                    />
                </label>
            </form>
        </Drawer>
    );
}
