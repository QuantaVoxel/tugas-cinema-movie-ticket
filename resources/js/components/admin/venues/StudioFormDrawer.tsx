import { useForm } from '@inertiajs/react';
import { useEffect, useMemo, type FormEvent } from 'react';
import {
    store as storeStudio,
    update as updateStudio,
} from '@/actions/App/Http/Controllers/Admin/StudioController';
import { SeatMap } from '@/components/cinema';
import { Badge, Button, Drawer, Input, Select } from '@/components/ui';
import { cn } from '@/lib/utils';
import {
    buildTemplateSeatRows,
    type CinemaItem,
    type StudioItem,
} from './types';

export interface StudioFormDrawerProps {
    open: boolean;
    onClose: () => void;
    cinemas: CinemaItem[];
    defaultCinemaId: number;
    editingStudio: StudioItem | null;
    onSaved?: (cinemaId: number) => void;
}

export function StudioFormDrawer({
    open,
    onClose,
    cinemas,
    defaultCinemaId,
    editingStudio,
    onSaved,
}: StudioFormDrawerProps) {
    const form = useForm({
        cinema_id: defaultCinemaId,
        name: '',
        r1_seats_per_side: 8,
        is_active: true,
    });

    useEffect(() => {
        if (!open) {
            return;
        }

        form.clearErrors();

        if (editingStudio) {
            form.setData({
                cinema_id: editingStudio.cinema_id,
                name: editingStudio.name,
                r1_seats_per_side: editingStudio.r1_seats_per_side,
                is_active: editingStudio.is_active,
            });
        } else {
            form.setData({
                cinema_id: defaultCinemaId || (cinemas[0]?.id ?? 0),
                name: '',
                r1_seats_per_side: 8,
                is_active: true,
            });
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [open, editingStudio?.id, defaultCinemaId]);

    const previewRows = useMemo(
        () => buildTemplateSeatRows(form.data.r1_seats_per_side === 9 ? 9 : 8),
        [form.data.r1_seats_per_side],
    );

    const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();

        const targetCinemaId = form.data.cinema_id;

        if (editingStudio) {
            form.put(updateStudio.url(editingStudio.id), {
                preserveScroll: true,
                onSuccess: () => {
                    onSaved?.(targetCinemaId);
                    onClose();
                },
            });

            return;
        }

        form.post(storeStudio.url(), {
            preserveScroll: true,
            onSuccess: () => {
                onSaved?.(targetCinemaId);
                onClose();
            },
        });
    };

    const formId = 'admin-studio-form';
    const isLayoutLocked = Boolean(editingStudio?.has_locked_layout);

    return (
        <Drawer
            open={open}
            onClose={onClose}
            size="lg"
            title={
                editingStudio
                    ? `Edit Studio: ${editingStudio.name}`
                    : 'Tambah Studio Baru'
            }
            description="Kursi R1–R7 & VIP di-generate otomatis dari konfigurasi baris R1."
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
                        {editingStudio
                            ? 'Simpan Perubahan'
                            : 'Buat Studio & Generate Kursi'}
                    </Button>
                </>
            }
        >
            <form id={formId} onSubmit={handleSubmit} className="space-y-4">
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <Select
                        label="Lokasi Bioskop"
                        value={String(form.data.cinema_id)}
                        disabled={isLayoutLocked}
                        onChange={(event) =>
                            form.setData(
                                'cinema_id',
                                Number(event.target.value),
                            )
                        }
                        error={form.errors.cinema_id}
                    >
                        {cinemas.map((cinema) => (
                            <option key={cinema.id} value={cinema.id}>
                                {cinema.name} ({cinema.city})
                            </option>
                        ))}
                    </Select>

                    <Input
                        label="Nama Studio"
                        placeholder="Contoh: Studio 1"
                        value={form.data.name}
                        onChange={(event) =>
                            form.setData('name', event.target.value)
                        }
                        error={form.errors.name}
                        required
                    />
                </div>

                <div className="space-y-2">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="text-xs font-medium text-[#23262D]">
                            Template Layout Kursi (R1–R7 + VIP)
                        </span>
                        {isLayoutLocked && (
                            <Badge variant="warning">
                                Terkunci (sudah ada jadwal tayang)
                            </Badge>
                        )}
                    </div>

                    <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                        {(
                            [
                                {
                                    perSide: 8,
                                    title: 'R1 Inset 8+8 (132 Kursi)',
                                    desc: 'R1: 16 kursi (inset) · R2–R7: 108 · VIP: 8',
                                },
                                {
                                    perSide: 9,
                                    title: 'R1 Penuh 9+9 (134 Kursi)',
                                    desc: 'R1: 18 kursi · R2–R7: 108 · VIP: 8',
                                },
                            ] as const
                        ).map((option) => {
                            const selected =
                                form.data.r1_seats_per_side === option.perSide;

                            return (
                                <button
                                    key={option.perSide}
                                    type="button"
                                    disabled={isLayoutLocked}
                                    onClick={() =>
                                        form.setData(
                                            'r1_seats_per_side',
                                            option.perSide,
                                        )
                                    }
                                    className={cn(
                                        'rounded-[14px] border p-3 text-left transition-all',
                                        selected
                                            ? 'border-[#6DBFE6] bg-[#6DBFE6]/10'
                                            : 'border-[#E6E8EB] bg-white hover:border-[#D5D8DD]',
                                        isLayoutLocked
                                            ? 'cursor-not-allowed opacity-60'
                                            : 'cursor-pointer',
                                    )}
                                >
                                    <p className="text-xs font-bold text-[#23262D]">
                                        {option.title}
                                    </p>
                                    <p className="mt-1 text-[11px] text-[#8A8F98]">
                                        {option.desc}
                                    </p>
                                </button>
                            );
                        })}
                    </div>

                    {form.errors.r1_seats_per_side && (
                        <p className="text-xs font-medium text-[#B83225]">
                            {form.errors.r1_seats_per_side}
                        </p>
                    )}
                </div>

                <div className="space-y-1.5">
                    <p className="text-xs font-medium text-[#23262D]">
                        Pratinjau Denah Kursi
                    </p>
                    <div className="max-h-[290px] overflow-auto rounded-[16px] border border-[#EEF0F2]">
                        <SeatMap
                            rows={previewRows}
                            selectedSeatIds={[]}
                            readOnly
                        />
                    </div>
                </div>

                <label className="flex cursor-pointer items-center gap-2.5 rounded-[12px] border border-[#EEF0F2] bg-[#F8F8F9] px-3.5 py-2.5 text-xs font-medium text-[#23262D]">
                    <input
                        type="checkbox"
                        checked={form.data.is_active}
                        onChange={(event) =>
                            form.setData('is_active', event.target.checked)
                        }
                        className="h-4 w-4 rounded accent-[#E8402F]"
                    />
                    <span>Studio aktif dan siap dijadwalkan</span>
                </label>
            </form>
        </Drawer>
    );
}
