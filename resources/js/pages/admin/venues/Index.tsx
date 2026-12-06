import { Head, router, useForm } from '@inertiajs/react';
import { useMemo, useState, type FormEvent } from 'react';
import {
    destroy as destroyCinema,
    store as storeCinema,
    update as updateCinema,
} from '@/actions/App/Http/Controllers/Admin/CinemaController';
import {
    destroy as destroyStudio,
    store as storeStudio,
    update as updateStudio,
} from '@/actions/App/Http/Controllers/Admin/StudioController';
import { AdminShell } from '@/components/admin/AdminShell';
import { SeatMap } from '@/components/cinema';
import {
    Badge,
    Button,
    Card,
    CardContent,
    CardDescription,
    CardHeader,
    CardTitle,
    Input,
    Modal,
    Select,
    Textarea,
} from '@/components/ui';
import type { SeatItem, SeatRow } from '@/types';

interface StudioItem {
    id: number;
    cinema_id: number;
    name: string;
    regular_rows: number;
    r1_seats_per_side: number;
    regular_seats_per_side: number;
    vip_seats_per_side: number;
    total_seats: number;
    is_active: boolean;
    showtimes_count: number;
    seats_count: number;
    has_locked_layout: boolean;
    seat_rows: SeatRow[];
}

interface CinemaItem {
    id: number;
    name: string;
    slug: string;
    city: string;
    address: string | null;
    timezone: string;
    is_active: boolean;
    studios: StudioItem[];
}

interface VenuesPageProps {
    cinemas: CinemaItem[];
    timezones: string[];
    pendingVerificationsCount?: number;
}

function buildTemplateSeatRows(r1SeatsPerSide: 8 | 9): SeatRow[] {
    const rows: SeatRow[] = [];

    for (let rowOrder = 1; rowOrder <= 7; rowOrder++) {
        const rowCode = `R${rowOrder}`;
        const perSide = rowOrder === 1 ? r1SeatsPerSide : 9;
        const isInset = rowOrder === 1 && r1SeatsPerSide < 9;
        const left: SeatItem[] = [];
        const right: SeatItem[] = [];

        for (let seatNumber = 1; seatNumber <= perSide * 2; seatNumber++) {
            const seat: SeatItem = {
                seat_id: rowOrder * 100 + seatNumber,
                id: `${rowCode}-S${seatNumber}`,
                row: rowCode,
                number: seatNumber,
                state: 'available',
                vip: false,
                price: 0,
            };

            if (seatNumber <= perSide) {
                left.push(seat);
            } else {
                right.push(seat);
            }
        }

        rows.push({
            label: rowCode,
            row_code: rowCode,
            is_vip: false,
            is_inset: isInset,
            has_walkway_after: rowOrder === 2,
            left,
            right,
        });
    }

    const vipLeft: SeatItem[] = [];
    const vipRight: SeatItem[] = [];

    for (let seatNumber = 1; seatNumber <= 8; seatNumber++) {
        const seat: SeatItem = {
            seat_id: 800 + seatNumber,
            id: `R8-S${seatNumber}`,
            row: 'VIP',
            number: seatNumber,
            state: 'available',
            vip: true,
            price: 0,
        };

        if (seatNumber <= 4) {
            vipLeft.push(seat);
        } else {
            vipRight.push(seat);
        }
    }

    rows.push({
        label: 'VIP',
        row_code: 'R8',
        is_vip: true,
        is_inset: false,
        has_walkway_after: false,
        left: vipLeft,
        right: vipRight,
    });

    return rows;
}

export default function VenuesIndex({
    cinemas,
    timezones,
    pendingVerificationsCount = 0,
}: VenuesPageProps) {
    const firstStudio = useMemo(() => {
        for (const cinema of cinemas) {
            if (cinema.studios.length > 0) {
                return cinema.studios[0];
            }
        }

        return null;
    }, [cinemas]);

    const [previewStudioId, setPreviewStudioId] = useState<number | null>(
        firstStudio?.id ?? null,
    );
    const [templatePreviewSide, setTemplatePreviewSide] = useState<8 | 9>(8);

    const [cinemaModalOpen, setCinemaModalOpen] = useState(false);
    const [editingCinema, setEditingCinema] = useState<CinemaItem | null>(null);

    const [studioModalOpen, setStudioModalOpen] = useState(false);
    const [editingStudio, setEditingStudio] = useState<StudioItem | null>(null);

    const [deleteTarget, setDeleteTarget] = useState<
        | { kind: 'cinema'; item: CinemaItem }
        | { kind: 'studio'; item: StudioItem; cinemaName: string }
        | null
    >(null);
    const [deleting, setDeleting] = useState(false);

    const cinemaForm = useForm({
        name: '',
        city: '',
        address: '',
        timezone: timezones[0] ?? 'Asia/Jakarta',
        is_active: true,
    });

    const studioForm = useForm({
        cinema_id: cinemas[0]?.id ?? 0,
        name: '',
        r1_seats_per_side: 8,
        is_active: true,
    });

    const selectedStudio = useMemo(() => {
        if (previewStudioId === null) {
            return null;
        }

        for (const cinema of cinemas) {
            const match = cinema.studios.find(
                (studio) => studio.id === previewStudioId,
            );
            if (match) {
                return { studio: match, cinema };
            }
        }

        return null;
    }, [cinemas, previewStudioId]);

    const totalStudios = useMemo(
        () =>
            cinemas.reduce((total, cinema) => total + cinema.studios.length, 0),
        [cinemas],
    );

    const totalSeats = useMemo(
        () =>
            cinemas.reduce(
                (total, cinema) =>
                    total +
                    cinema.studios.reduce(
                        (studioTotal, studio) =>
                            studioTotal + studio.total_seats,
                        0,
                    ),
                0,
            ),
        [cinemas],
    );

    const activeCinemasCount = useMemo(
        () => cinemas.filter((cinema) => cinema.is_active).length,
        [cinemas],
    );

    const previewRows = useMemo(() => {
        if (selectedStudio && selectedStudio.studio.seat_rows.length > 0) {
            return selectedStudio.studio.seat_rows;
        }

        return buildTemplateSeatRows(templatePreviewSide);
    }, [selectedStudio, templatePreviewSide]);

    const previewTotalSeats = selectedStudio
        ? selectedStudio.studio.total_seats
        : templatePreviewSide === 8
          ? 132
          : 134;

    const previewR1PerSide = selectedStudio
        ? selectedStudio.studio.r1_seats_per_side
        : templatePreviewSide;

    const openCreateCinema = () => {
        setEditingCinema(null);
        cinemaForm.clearErrors();
        cinemaForm.setData({
            name: '',
            city: '',
            address: '',
            timezone: timezones[0] ?? 'Asia/Jakarta',
            is_active: true,
        });
        setCinemaModalOpen(true);
    };

    const openEditCinema = (cinema: CinemaItem) => {
        setEditingCinema(cinema);
        cinemaForm.clearErrors();
        cinemaForm.setData({
            name: cinema.name,
            city: cinema.city,
            address: cinema.address ?? '',
            timezone: cinema.timezone,
            is_active: cinema.is_active,
        });
        setCinemaModalOpen(true);
    };

    const submitCinema = (event: FormEvent) => {
        event.preventDefault();

        if (editingCinema) {
            cinemaForm.put(updateCinema.url(editingCinema.id), {
                preserveScroll: true,
                onSuccess: () => setCinemaModalOpen(false),
            });

            return;
        }

        cinemaForm.post(storeCinema.url(), {
            preserveScroll: true,
            onSuccess: () => setCinemaModalOpen(false),
        });
    };

    const openCreateStudio = (cinemaId?: number) => {
        const defaultCinemaId = cinemaId ?? cinemas[0]?.id ?? 0;
        setEditingStudio(null);
        studioForm.clearErrors();
        studioForm.setData({
            cinema_id: defaultCinemaId,
            name: '',
            r1_seats_per_side: 8,
            is_active: true,
        });
        setStudioModalOpen(true);
    };

    const openEditStudio = (studio: StudioItem) => {
        setEditingStudio(studio);
        studioForm.clearErrors();
        studioForm.setData({
            cinema_id: studio.cinema_id,
            name: studio.name,
            r1_seats_per_side: studio.r1_seats_per_side,
            is_active: studio.is_active,
        });
        setStudioModalOpen(true);
    };

    const submitStudio = (event: FormEvent) => {
        event.preventDefault();

        if (editingStudio) {
            studioForm.put(updateStudio.url(editingStudio.id), {
                preserveScroll: true,
                onSuccess: () => {
                    setStudioModalOpen(false);
                    setPreviewStudioId(editingStudio.id);
                },
            });

            return;
        }

        studioForm.post(storeStudio.url(), {
            preserveScroll: true,
            onSuccess: () => setStudioModalOpen(false),
        });
    };

    const confirmDelete = () => {
        if (!deleteTarget) {
            return;
        }

        setDeleting(true);

        const targetUrl =
            deleteTarget.kind === 'cinema'
                ? destroyCinema.url(deleteTarget.item.id)
                : destroyStudio.url(deleteTarget.item.id);

        router.delete(targetUrl, {
            preserveScroll: true,
            onSuccess: () => {
                if (
                    deleteTarget.kind === 'studio' &&
                    previewStudioId === deleteTarget.item.id
                ) {
                    setPreviewStudioId(null);
                }
                setDeleteTarget(null);
            },
            onFinish: () => setDeleting(false),
        });
    };

    const modalStudioPreviewRows = useMemo(
        () =>
            buildTemplateSeatRows(
                studioForm.data.r1_seats_per_side === 9 ? 9 : 8,
            ),
        [studioForm.data.r1_seats_per_side],
    );

    return (
        <AdminShell
            title="Lokasi & Studio"
            subtitle="Kelola cabang bioskop, studio R1–R7 + VIP (132/134 kursi), serta pratinjau layout kursi."
            activeNav="venues"
            pendingVerificationsCount={pendingVerificationsCount}
            actions={
                <div className="flex flex-wrap items-center gap-2.5">
                    {cinemas.length > 0 && (
                        <Button
                            variant="outline"
                            size="sm"
                            onClick={() => openCreateStudio()}
                        >
                            + Tambah Studio
                        </Button>
                    )}
                    <Button
                        variant="primary"
                        size="sm"
                        onClick={openCreateCinema}
                    >
                        + Tambah Lokasi
                    </Button>
                </div>
            }
        >
            <Head title="Admin — Lokasi & Studio" />

            {/* Summary Strip */}
            <section className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <Card>
                    <CardContent className="flex items-center justify-between pt-5 pb-5">
                        <div>
                            <p className="text-xs font-medium text-[#8A8F98]">
                                Cabang Bioskop
                            </p>
                            <p className="mt-1 text-2xl font-bold text-[#23262D]">
                                {cinemas.length}
                            </p>
                        </div>
                        <Badge variant="blue">{activeCinemasCount} Aktif</Badge>
                    </CardContent>
                </Card>

                <Card>
                    <CardContent className="flex items-center justify-between pt-5 pb-5">
                        <div>
                            <p className="text-xs font-medium text-[#8A8F98]">
                                Total Studio
                            </p>
                            <p className="mt-1 text-2xl font-bold text-[#23262D]">
                                {totalStudios}
                            </p>
                        </div>
                        <Badge variant="neutral">R1–R7 + VIP</Badge>
                    </CardContent>
                </Card>

                <Card>
                    <CardContent className="flex items-center justify-between pt-5 pb-5">
                        <div>
                            <p className="text-xs font-medium text-[#8A8F98]">
                                Total Kapasitas Kursi
                            </p>
                            <p className="mt-1 text-2xl font-bold text-[#23262D]">
                                {totalSeats.toLocaleString('id-ID')}
                            </p>
                        </div>
                        <Badge variant="muted">132 / 134 per studio</Badge>
                    </CardContent>
                </Card>
            </section>

            {/* Main 2-column content: Cinemas & Studios list + SeatMap preview */}
            <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
                <div className="space-y-4 xl:col-span-6">
                    {cinemas.length === 0 ? (
                        <Card>
                            <CardContent className="flex flex-col items-center justify-center py-12 text-center">
                                <p className="text-sm font-semibold text-[#23262D]">
                                    Belum ada lokasi bioskop
                                </p>
                                <p className="mt-1 max-w-sm text-xs text-[#8A8F98]">
                                    Tambahkan cabang bioskop pertama untuk mulai
                                    membuat studio dan men-generate layout kursi
                                    R1–R7 &amp; VIP.
                                </p>
                                <Button
                                    variant="primary"
                                    size="sm"
                                    className="mt-4"
                                    onClick={openCreateCinema}
                                >
                                    + Tambah Lokasi Pertama
                                </Button>
                            </CardContent>
                        </Card>
                    ) : (
                        cinemas.map((cinema) => (
                            <Card key={cinema.id}>
                                <CardHeader className="flex-wrap gap-3 border-b border-[#EEF0F2] pb-4">
                                    <div className="min-w-0 flex-1 space-y-1">
                                        <div className="flex flex-wrap items-center gap-2">
                                            <CardTitle className="truncate">
                                                {cinema.name}
                                            </CardTitle>
                                            <Badge
                                                variant={
                                                    cinema.is_active
                                                        ? 'blue'
                                                        : 'muted'
                                                }
                                            >
                                                {cinema.is_active
                                                    ? 'Aktif'
                                                    : 'Nonaktif'}
                                            </Badge>
                                            <Badge variant="neutral">
                                                {cinema.timezone}
                                            </Badge>
                                        </div>
                                        <CardDescription>
                                            {cinema.city}
                                            {cinema.address
                                                ? ` · ${cinema.address}`
                                                : ''}
                                        </CardDescription>
                                    </div>

                                    <div className="flex flex-wrap items-center gap-2">
                                        <Button
                                            variant="secondary"
                                            size="sm"
                                            onClick={() =>
                                                openCreateStudio(cinema.id)
                                            }
                                        >
                                            + Studio
                                        </Button>
                                        <Button
                                            variant="outline"
                                            size="sm"
                                            onClick={() =>
                                                openEditCinema(cinema)
                                            }
                                        >
                                            Edit
                                        </Button>
                                        <Button
                                            variant="ghost"
                                            size="sm"
                                            onClick={() =>
                                                setDeleteTarget({
                                                    kind: 'cinema',
                                                    item: cinema,
                                                })
                                            }
                                            className="text-[#C42D1E] hover:bg-[#FFF5F4] hover:text-[#B83225]"
                                        >
                                            Hapus
                                        </Button>
                                    </div>
                                </CardHeader>

                                <CardContent className="pt-4">
                                    {cinema.studios.length === 0 ? (
                                        <div className="flex items-center justify-between rounded-[14px] border border-dashed border-[#E6E8EB] bg-[#F8F8F9] px-4 py-3 text-xs text-[#8A8F98]">
                                            <span>
                                                Belum ada studio di lokasi ini.
                                            </span>
                                            <button
                                                type="button"
                                                onClick={() =>
                                                    openCreateStudio(cinema.id)
                                                }
                                                className="cursor-pointer font-semibold text-[#3FA9D8] hover:underline"
                                            >
                                                Tambah Studio
                                            </button>
                                        </div>
                                    ) : (
                                        <div className="space-y-2.5">
                                            {cinema.studios.map((studio) => {
                                                const isPreviewing =
                                                    selectedStudio?.studio
                                                        .id === studio.id;

                                                return (
                                                    <div
                                                        key={studio.id}
                                                        className={`flex flex-wrap items-center justify-between gap-3 rounded-[14px] border p-3.5 transition-colors ${
                                                            isPreviewing
                                                                ? 'border-[#6DBFE6] bg-[#6DBFE6]/8'
                                                                : 'border-[#EEF0F2] bg-[#F8F8F9]'
                                                        }`}
                                                    >
                                                        <div className="min-w-0 flex-1 space-y-1">
                                                            <div className="flex flex-wrap items-center gap-2">
                                                                <span className="text-sm font-bold text-[#23262D]">
                                                                    {
                                                                        studio.name
                                                                    }
                                                                </span>
                                                                <Badge
                                                                    variant={
                                                                        studio.is_active
                                                                            ? 'success'
                                                                            : 'muted'
                                                                    }
                                                                >
                                                                    {studio.is_active
                                                                        ? 'Aktif'
                                                                        : 'Nonaktif'}
                                                                </Badge>
                                                                <Badge variant="neutral">
                                                                    {
                                                                        studio.total_seats
                                                                    }{' '}
                                                                    kursi
                                                                </Badge>
                                                            </div>
                                                            <p className="text-[11px] text-[#8A8F98]">
                                                                R1:{' '}
                                                                {
                                                                    studio.r1_seats_per_side
                                                                }
                                                                +
                                                                {
                                                                    studio.r1_seats_per_side
                                                                }{' '}
                                                                · R2–R7: 9+9 ·
                                                                VIP: 4+4 ·{' '}
                                                                {
                                                                    studio.showtimes_count
                                                                }{' '}
                                                                jadwal
                                                            </p>
                                                        </div>

                                                        <div className="flex flex-wrap items-center gap-1.5">
                                                            <Button
                                                                variant={
                                                                    isPreviewing
                                                                        ? 'accent'
                                                                        : 'outline'
                                                                }
                                                                size="sm"
                                                                onClick={() =>
                                                                    setPreviewStudioId(
                                                                        studio.id,
                                                                    )
                                                                }
                                                            >
                                                                Pratinjau
                                                            </Button>
                                                            <Button
                                                                variant="outline"
                                                                size="sm"
                                                                onClick={() =>
                                                                    openEditStudio(
                                                                        studio,
                                                                    )
                                                                }
                                                            >
                                                                Edit
                                                            </Button>
                                                            <Button
                                                                variant="ghost"
                                                                size="sm"
                                                                onClick={() =>
                                                                    setDeleteTarget(
                                                                        {
                                                                            kind: 'studio',
                                                                            item: studio,
                                                                            cinemaName:
                                                                                cinema.name,
                                                                        },
                                                                    )
                                                                }
                                                                className="text-[#C42D1E] hover:bg-[#FFF5F4] hover:text-[#B83225]"
                                                            >
                                                                Hapus
                                                            </Button>
                                                        </div>
                                                    </div>
                                                );
                                            })}
                                        </div>
                                    )}
                                </CardContent>
                            </Card>
                        ))
                    )}
                </div>

                {/* Seat Layout Preview Panel */}
                <div className="xl:col-span-6">
                    <Card elevated className="overflow-hidden">
                        <CardHeader className="flex-wrap items-center justify-between gap-3 border-b border-[#EEF0F2] pb-4">
                            <div>
                                <CardTitle>
                                    {selectedStudio
                                        ? `Pratinjau Kursi: ${selectedStudio.cinema.name} · ${selectedStudio.studio.name}`
                                        : 'Pratinjau Template Layout Kursi'}
                                </CardTitle>
                                <CardDescription>
                                    R1 ({previewR1PerSide}+{previewR1PerSide}) ·
                                    R2–R7 (9+9 + walkway R2/R3) · VIP (R8, 4+4)
                                    = {previewTotalSeats} kursi
                                </CardDescription>
                            </div>

                            <div className="flex items-center gap-1.5">
                                {selectedStudio ? (
                                    <Button
                                        variant="secondary"
                                        size="sm"
                                        onClick={() => setPreviewStudioId(null)}
                                    >
                                        Bandingkan Template
                                    </Button>
                                ) : (
                                    <>
                                        <Button
                                            variant={
                                                templatePreviewSide === 8
                                                    ? 'accent'
                                                    : 'outline'
                                            }
                                            size="sm"
                                            onClick={() =>
                                                setTemplatePreviewSide(8)
                                            }
                                        >
                                            132 Kursi (R1 8+8)
                                        </Button>
                                        <Button
                                            variant={
                                                templatePreviewSide === 9
                                                    ? 'accent'
                                                    : 'outline'
                                            }
                                            size="sm"
                                            onClick={() =>
                                                setTemplatePreviewSide(9)
                                            }
                                        >
                                            134 Kursi (R1 9+9)
                                        </Button>
                                    </>
                                )}
                            </div>
                        </CardHeader>

                        <div className="overflow-x-auto">
                            <SeatMap
                                rows={previewRows}
                                selectedSeatIds={[]}
                                readOnly
                            />
                        </div>
                    </Card>
                </div>
            </div>

            {/* Cinema Create / Edit Modal */}
            <Modal
                open={cinemaModalOpen}
                onClose={() => setCinemaModalOpen(false)}
                title={
                    editingCinema
                        ? `Edit Lokasi: ${editingCinema.name}`
                        : 'Tambah Lokasi Bioskop'
                }
                description="Atur informasi cabang bioskop beserta zona waktu lokal untuk penjadwalan."
                size="md"
            >
                <form onSubmit={submitCinema} className="space-y-4">
                    <Input
                        label="Nama Lokasi"
                        placeholder="Contoh: Prospect Mall"
                        value={cinemaForm.data.name}
                        onChange={(event) =>
                            cinemaForm.setData('name', event.target.value)
                        }
                        error={cinemaForm.errors.name}
                        required
                    />

                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                        <Input
                            label="Kota"
                            placeholder="Contoh: Jakarta Selatan"
                            value={cinemaForm.data.city}
                            onChange={(event) =>
                                cinemaForm.setData('city', event.target.value)
                            }
                            error={cinemaForm.errors.city}
                            required
                        />

                        <Select
                            label="Timezone Cabang"
                            value={cinemaForm.data.timezone}
                            onChange={(event) =>
                                cinemaForm.setData(
                                    'timezone',
                                    event.target.value,
                                )
                            }
                            error={cinemaForm.errors.timezone}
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
                        value={cinemaForm.data.address}
                        onChange={(event) =>
                            cinemaForm.setData('address', event.target.value)
                        }
                        error={cinemaForm.errors.address}
                    />

                    <label className="flex cursor-pointer items-center gap-2.5 rounded-[12px] border border-[#EEF0F2] bg-[#F8F8F9] px-3.5 py-2.5 text-xs font-medium text-[#23262D]">
                        <input
                            type="checkbox"
                            checked={cinemaForm.data.is_active}
                            onChange={(event) =>
                                cinemaForm.setData(
                                    'is_active',
                                    event.target.checked,
                                )
                            }
                            className="h-4 w-4 rounded accent-[#E8402F]"
                        />
                        <span>Aktifkan lokasi di halaman pemilih pembeli</span>
                    </label>

                    <div className="flex items-center justify-end gap-2.5 pt-2">
                        <Button
                            variant="outline"
                            onClick={() => setCinemaModalOpen(false)}
                        >
                            Batal
                        </Button>
                        <Button
                            type="submit"
                            variant="primary"
                            isLoading={cinemaForm.processing}
                        >
                            {editingCinema
                                ? 'Simpan Perubahan'
                                : 'Simpan Lokasi'}
                        </Button>
                    </div>
                </form>
            </Modal>

            {/* Studio Create / Edit Modal */}
            <Modal
                open={studioModalOpen}
                onClose={() => setStudioModalOpen(false)}
                title={
                    editingStudio
                        ? `Edit Studio: ${editingStudio.name}`
                        : 'Tambah Studio Baru'
                }
                description="Kursi R1–R7 & VIP di-generate otomatis dari konfigurasi baris R1."
                size="lg"
            >
                <form onSubmit={submitStudio} className="space-y-4">
                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                        <Select
                            label="Lokasi Bioskop"
                            value={String(studioForm.data.cinema_id)}
                            disabled={Boolean(editingStudio?.has_locked_layout)}
                            onChange={(event) =>
                                studioForm.setData(
                                    'cinema_id',
                                    Number(event.target.value),
                                )
                            }
                            error={studioForm.errors.cinema_id}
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
                            value={studioForm.data.name}
                            onChange={(event) =>
                                studioForm.setData('name', event.target.value)
                            }
                            error={studioForm.errors.name}
                            required
                        />
                    </div>

                    <div className="space-y-2">
                        <div className="flex items-center justify-between">
                            <span className="text-xs font-medium text-[#23262D]">
                                Template Layout Kursi (R1–R7 + VIP)
                            </span>
                            {editingStudio?.has_locked_layout && (
                                <Badge variant="warning">
                                    Terkunci (sudah ada jadwal tayang)
                                </Badge>
                            )}
                        </div>

                        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                            {[
                                {
                                    perSide: 8 as const,
                                    total: 132,
                                    title: 'R1 Inset 8+8 (132 Kursi)',
                                    desc: 'R1: 16 kursi (inset) · R2–R7: 108 kursi · VIP: 8 kursi',
                                },
                                {
                                    perSide: 9 as const,
                                    total: 134,
                                    title: 'R1 Penuh 9+9 (134 Kursi)',
                                    desc: 'R1: 18 kursi · R2–R7: 108 kursi · VIP: 8 kursi',
                                },
                            ].map((option) => {
                                const selected =
                                    studioForm.data.r1_seats_per_side ===
                                    option.perSide;
                                const locked = Boolean(
                                    editingStudio?.has_locked_layout,
                                );

                                return (
                                    <button
                                        key={option.perSide}
                                        type="button"
                                        disabled={locked}
                                        onClick={() =>
                                            studioForm.setData(
                                                'r1_seats_per_side',
                                                option.perSide,
                                            )
                                        }
                                        className={`rounded-[14px] border p-3.5 text-left transition-all ${
                                            selected
                                                ? 'border-[#6DBFE6] bg-[#6DBFE6]/10'
                                                : 'border-[#E6E8EB] bg-white hover:border-[#D5D8DD]'
                                        } ${locked ? 'cursor-not-allowed opacity-60' : 'cursor-pointer'}`}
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
                        {studioForm.errors.r1_seats_per_side && (
                            <p className="text-xs font-medium text-[#B83225]">
                                {studioForm.errors.r1_seats_per_side}
                            </p>
                        )}
                    </div>

                    <div className="max-h-[260px] overflow-auto rounded-[16px] border border-[#EEF0F2]">
                        <SeatMap
                            rows={modalStudioPreviewRows}
                            selectedSeatIds={[]}
                            readOnly
                        />
                    </div>

                    <label className="flex cursor-pointer items-center gap-2.5 rounded-[12px] border border-[#EEF0F2] bg-[#F8F8F9] px-3.5 py-2.5 text-xs font-medium text-[#23262D]">
                        <input
                            type="checkbox"
                            checked={studioForm.data.is_active}
                            onChange={(event) =>
                                studioForm.setData(
                                    'is_active',
                                    event.target.checked,
                                )
                            }
                            className="h-4 w-4 rounded accent-[#E8402F]"
                        />
                        <span>Studio aktif dan siap dijadwalkan</span>
                    </label>

                    <div className="flex items-center justify-end gap-2.5 pt-2">
                        <Button
                            variant="outline"
                            onClick={() => setStudioModalOpen(false)}
                        >
                            Batal
                        </Button>
                        <Button
                            type="submit"
                            variant="primary"
                            isLoading={studioForm.processing}
                        >
                            {editingStudio
                                ? 'Simpan Perubahan'
                                : 'Buat Studio & Generate Kursi'}
                        </Button>
                    </div>
                </form>
            </Modal>

            {/* Delete Confirmation Modal */}
            <Modal
                open={deleteTarget !== null}
                onClose={() => !deleting && setDeleteTarget(null)}
                title={
                    deleteTarget?.kind === 'cinema'
                        ? 'Hapus Lokasi Bioskop?'
                        : 'Hapus Studio?'
                }
                description={
                    deleteTarget?.kind === 'cinema'
                        ? `Lokasi "${deleteTarget.item.name}" beserta studio kosong di dalamnya akan dihapus permanen.`
                        : deleteTarget
                          ? `Studio "${deleteTarget.item.name}" di ${deleteTarget.cinemaName} beserta template kursinya akan dihapus permanen.`
                          : undefined
                }
                size="sm"
            >
                <div className="flex items-center justify-end gap-2.5">
                    <Button
                        variant="outline"
                        disabled={deleting}
                        onClick={() => setDeleteTarget(null)}
                    >
                        Batal
                    </Button>
                    <Button
                        variant="primary"
                        isLoading={deleting}
                        onClick={confirmDelete}
                    >
                        Ya, Hapus
                    </Button>
                </div>
            </Modal>
        </AdminShell>
    );
}
