import { useForm } from '@inertiajs/react';
import { useEffect, type FormEvent } from 'react';
import {
    store as storeCinema,
    update as updateCinema,
} from '@/actions/App/Http/Controllers/Admin/CinemaController';
import { Button, Input, Modal, Select, Textarea } from '@/components/ui';
import type { CinemaItem } from './types';

export interface CinemaFormModalProps {
    open: boolean;
    onClose: () => void;
    editingCinema: CinemaItem | null;
    timezones: string[];
}

export function CinemaFormModal({
    open,
    onClose,
    editingCinema,
    timezones,
}: CinemaFormModalProps) {
    const form = useForm({
        name: '',
        city: '',
        address: '',
        timezone: timezones[0] ?? 'Asia/Jakarta',
        is_active: true,
    });

    useEffect(() => {
        if (!open) {
            return;
        }

        form.clearErrors();

        if (editingCinema) {
            form.setData({
                name: editingCinema.name,
                city: editingCinema.city,
                address: editingCinema.address ?? '',
                timezone: editingCinema.timezone,
                is_active: editingCinema.is_active,
            });
        } else {
            form.setData({
                name: '',
                city: '',
                address: '',
                timezone: timezones[0] ?? 'Asia/Jakarta',
                is_active: true,
            });
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [open, editingCinema?.id]);

    const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();

        if (editingCinema) {
            form.put(updateCinema.url(editingCinema.id), {
                preserveScroll: true,
                onSuccess: () => onClose(),
            });

            return;
        }

        form.post(storeCinema.url(), {
            preserveScroll: true,
            onSuccess: () => onClose(),
        });
    };

    const formId = 'admin-cinema-form';

    return (
        <Modal
            open={open}
            onClose={onClose}
            title={
                editingCinema
                    ? `Edit Lokasi: ${editingCinema.name}`
                    : 'Tambah Lokasi Bioskop'
            }
            description="Atur informasi cabang bioskop beserta zona waktu lokal untuk penjadwalan."
            size="md"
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
                        {editingCinema ? 'Simpan Perubahan' : 'Simpan Lokasi'}
                    </Button>
                </>
            }
        >
            <form id={formId} onSubmit={handleSubmit} className="space-y-4">
                <Input
                    label="Nama Lokasi"
                    placeholder="Contoh: Prospect Mall"
                    value={form.data.name}
                    onChange={(event) =>
                        form.setData('name', event.target.value)
                    }
                    error={form.errors.name}
                    required
                />

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <Input
                        label="Kota"
                        placeholder="Contoh: Jakarta Selatan"
                        value={form.data.city}
                        onChange={(event) =>
                            form.setData('city', event.target.value)
                        }
                        error={form.errors.city}
                        required
                    />

                    <Select
                        label="Timezone Cabang"
                        value={form.data.timezone}
                        onChange={(event) =>
                            form.setData('timezone', event.target.value)
                        }
                        error={form.errors.timezone}
                    >
                        {timezones.map((timezone) => (
                            <option key={timezone} value={timezone}>
                                {timezone}
                            </option>
                        ))}
                    </Select>
                </div>

                <Textarea
                    label="Alamat Lengkap (Opsional)"
                    placeholder="Jl. Metro Pondok Indah Kav. 4..."
                    value={form.data.address}
                    onChange={(event) =>
                        form.setData('address', event.target.value)
                    }
                    error={form.errors.address}
                />

                <label className="flex cursor-pointer items-center gap-2.5 rounded-[12px] border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3.5 py-2.5 text-xs font-medium text-[var(--text-primary)] transition-colors hover:border-[var(--border-control)]">
                    <input
                        type="checkbox"
                        checked={form.data.is_active}
                        onChange={(event) =>
                            form.setData('is_active', event.target.checked)
                        }
                        className="h-4 w-4 rounded accent-[var(--accent-primary)] focus-ring"
                    />
                    <span>Aktifkan lokasi di halaman pemilih pembeli</span>
                </label>
            </form>
        </Modal>
    );
}
