import { Head, router, usePage } from '@inertiajs/react';
import { useMemo, useState } from 'react';
import { destroy as destroyCinema } from '@/actions/App/Http/Controllers/Admin/CinemaController';
import { destroy as destroyStudio } from '@/actions/App/Http/Controllers/Admin/StudioController';
import { AdminShell } from '@/components/admin/AdminShell';
import {
    CinemaFormModal,
    SeatPreviewModal,
    StudioFormDrawer,
    type CinemaItem,
    type StudioItem,
    type VenuesPageProps,
} from '@/components/admin/venues';
import { Badge, Button, Modal, SplitPane } from '@/components/ui';
import { cn } from '@/lib/utils';
import type { SharedProps } from '@/types';

export default function VenuesIndex({
    cinemas,
    timezones,
    pendingVerificationsCount = 0,
}: VenuesPageProps) {
    const { props } = usePage<SharedProps>();
    const pageErrors = props.errors as Record<string, string | undefined>;
    const actionError = pageErrors.cinema ?? pageErrors.studio;

    const [selectedCinemaId, setSelectedCinemaId] = useState<number | null>(
        cinemas[0]?.id ?? null,
    );
    const [searchQuery, setSearchQuery] = useState('');

    const [cinemaModalOpen, setCinemaModalOpen] = useState(false);
    const [editingCinema, setEditingCinema] = useState<CinemaItem | null>(null);

    const [studioDrawerOpen, setStudioDrawerOpen] = useState(false);
    const [editingStudio, setEditingStudio] = useState<StudioItem | null>(null);
    const [studioDefaultCinemaId, setStudioDefaultCinemaId] = useState<number>(
        cinemas[0]?.id ?? 0,
    );

    const [previewTarget, setPreviewTarget] = useState<{
        studio: StudioItem | null;
        cinema: CinemaItem | null;
    } | null>(null);

    const [deleteTarget, setDeleteTarget] = useState<
        | { kind: 'cinema'; item: CinemaItem }
        | { kind: 'studio'; item: StudioItem; cinemaName: string }
        | null
    >(null);
    const [deleting, setDeleting] = useState(false);

    const filteredCinemas = useMemo(() => {
        const keyword = searchQuery.trim().toLowerCase();
        if (!keyword) {
            return cinemas;
        }

        return cinemas.filter(
            (cinema) =>
                cinema.name.toLowerCase().includes(keyword) ||
                cinema.city.toLowerCase().includes(keyword),
        );
    }, [cinemas, searchQuery]);

    const activeCinema = useMemo(() => {
        if (cinemas.length === 0) {
            return null;
        }

        return (
            cinemas.find((cinema) => cinema.id === selectedCinemaId) ??
            cinemas[0]
        );
    }, [cinemas, selectedCinemaId]);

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

    const openCreateCinema = () => {
        setEditingCinema(null);
        setCinemaModalOpen(true);
    };

    const openEditCinema = (cinema: CinemaItem) => {
        setEditingCinema(cinema);
        setCinemaModalOpen(true);
    };

    const openCreateStudio = (cinemaId?: number) => {
        setEditingStudio(null);
        setStudioDefaultCinemaId(
            cinemaId ?? activeCinema?.id ?? cinemas[0]?.id ?? 0,
        );
        setStudioDrawerOpen(true);
    };

    const openEditStudio = (studio: StudioItem) => {
        setEditingStudio(studio);
        setStudioDefaultCinemaId(studio.cinema_id);
        setStudioDrawerOpen(true);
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
                    deleteTarget.kind === 'cinema' &&
                    selectedCinemaId === deleteTarget.item.id
                ) {
                    const remaining = cinemas.find(
                        (item) => item.id !== deleteTarget.item.id,
                    );
                    setSelectedCinemaId(remaining?.id ?? null);
                }
                setDeleteTarget(null);
            },
            onFinish: () => setDeleting(false),
        });
    };

    return (
        <AdminShell
            title="Lokasi & Studio"
            subtitle="Kelola cabang bioskop dan konfigurasi studio R1–R7 + VIP dalam tampilan master-detail."
            activeNav="venues"
            fullHeight
            maxWidth="wide"
            pendingVerificationsCount={pendingVerificationsCount}
            actions={
                <>
                    <Button
                        variant="ghost"
                        size="sm"
                        onClick={() =>
                            setPreviewTarget({ studio: null, cinema: null })
                        }
                    >
                        Template Kursi
                    </Button>
                    {cinemas.length > 0 && (
                        <Button
                            variant="outline"
                            size="sm"
                            onClick={() => openCreateStudio(activeCinema?.id)}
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
                </>
            }
            toolbar={
                <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="flex flex-wrap items-center gap-2">
                        <Badge variant="blue">
                            {activeCinemasCount}/{cinemas.length} Lokasi Aktif
                        </Badge>
                        <Badge variant="neutral">
                            {totalStudios} Studio (R1–R7 + VIP)
                        </Badge>
                        <Badge variant="muted">
                            {totalSeats.toLocaleString('id-ID')} Total Kursi
                        </Badge>
                    </div>

                    <div className="relative w-full sm:w-64">
                        <input
                            type="search"
                            value={searchQuery}
                            onChange={(event) =>
                                setSearchQuery(event.target.value)
                            }
                            placeholder="Cari lokasi atau kota..."
                            aria-label="Cari lokasi atau kota"
                            className="h-9 w-full rounded-[10px] border border-[#E6E8EB] bg-[#F8F8F9] pr-3 pl-8 text-xs text-[#23262D] transition-colors placeholder:text-[#8A8F98] focus:border-[#6DBFE6] focus:bg-white focus:outline-none"
                        />
                        <svg
                            className="pointer-events-none absolute top-1/2 left-2.5 h-3.5 w-3.5 -translate-y-1/2 text-[#8A8F98]"
                            viewBox="0 0 24 24"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="2"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            aria-hidden="true"
                        >
                            <circle cx="11" cy="11" r="8" />
                            <path d="m21 21-4.3-4.3" />
                        </svg>
                    </div>
                </div>
            }
        >
            <Head title="Admin — Lokasi & Studio" />

            {actionError && (
                <div
                    role="alert"
                    className="shrink-0 rounded-[12px] border border-[#E8402F]/25 bg-[#FFF5F4] px-4 py-2.5 text-xs font-medium text-[#B83225]"
                >
                    {actionError}
                </div>
            )}

            {cinemas.length === 0 ? (
                <div className="flex flex-1 flex-col items-center justify-center rounded-[20px] border border-dashed border-[#E6E8EB] bg-white p-10 text-center">
                    <p className="text-sm font-bold text-[#23262D]">
                        Belum ada lokasi bioskop
                    </p>
                    <p className="mt-1 max-w-sm text-xs text-[#8A8F98]">
                        Tambahkan cabang bioskop pertama untuk mulai membuat
                        studio dan men-generate layout kursi R1–R7 &amp; VIP.
                    </p>
                    <Button
                        variant="primary"
                        size="sm"
                        className="mt-4"
                        onClick={openCreateCinema}
                    >
                        + Tambah Lokasi Pertama
                    </Button>
                </div>
            ) : (
                <SplitPane
                    ratio="1/3"
                    height="fill"
                    surface="card"
                    gap="sm"
                    leftAriaLabel="Daftar Lokasi Bioskop"
                    rightAriaLabel="Detail Studio Lokasi Terpilih"
                    leftHeader={
                        <div className="flex items-center justify-between gap-2">
                            <div className="flex items-center gap-2">
                                <h2 className="text-sm font-bold text-[#23262D]">
                                    Daftar Lokasi
                                </h2>
                                <Badge variant="neutral">
                                    {filteredCinemas.length}
                                </Badge>
                            </div>
                            <button
                                type="button"
                                onClick={openCreateCinema}
                                className="cursor-pointer rounded-[8px] bg-[#F3F4F6] px-2.5 py-1 text-[11px] font-semibold text-[#23262D] transition-colors hover:bg-[#E8E9EC]"
                            >
                                + Lokasi
                            </button>
                        </div>
                    }
                    leftBodyClassName="p-2.5"
                    left={
                        filteredCinemas.length === 0 ? (
                            <div className="flex flex-col items-center justify-center py-10 text-center">
                                <p className="text-xs font-semibold text-[#23262D]">
                                    Lokasi tidak ditemukan
                                </p>
                                <p className="mt-1 text-[11px] text-[#8A8F98]">
                                    Ubah kata kunci pencarian Anda.
                                </p>
                            </div>
                        ) : (
                            <div className="space-y-1.5">
                                {filteredCinemas.map((cinema) => {
                                    const isSelected =
                                        activeCinema?.id === cinema.id;
                                    const cinemaSeats = cinema.studios.reduce(
                                        (sum, studio) =>
                                            sum + studio.total_seats,
                                        0,
                                    );

                                    return (
                                        <button
                                            key={cinema.id}
                                            type="button"
                                            onClick={() =>
                                                setSelectedCinemaId(cinema.id)
                                            }
                                            aria-current={
                                                isSelected ? 'true' : undefined
                                            }
                                            className={cn(
                                                'group relative flex w-full cursor-pointer flex-col gap-1.5 rounded-[14px] border p-3 text-left transition-all duration-150',
                                                isSelected
                                                    ? 'border-[#6DBFE6] bg-[#6DBFE6]/10 shadow-[0_2px_10px_rgba(109,191,230,0.14)]'
                                                    : 'border-transparent bg-[#F8F8F9] hover:border-[#E6E8EB] hover:bg-white',
                                            )}
                                        >
                                            <div className="flex items-start justify-between gap-2">
                                                <p className="truncate text-xs font-bold text-[#23262D]">
                                                    {cinema.name}
                                                </p>
                                                <Badge
                                                    variant={
                                                        cinema.is_active
                                                            ? 'success'
                                                            : 'muted'
                                                    }
                                                    className="shrink-0"
                                                >
                                                    {cinema.is_active
                                                        ? 'Aktif'
                                                        : 'Nonaktif'}
                                                </Badge>
                                            </div>
                                            <p className="truncate text-[11px] text-[#6B7078]">
                                                {cinema.city} ·{' '}
                                                {cinema.timezone}
                                            </p>
                                            <div className="flex items-center justify-between pt-0.5 text-[11px] text-[#8A8F98]">
                                                <span>
                                                    <strong className="text-[#23262D]">
                                                        {cinema.studios.length}
                                                    </strong>{' '}
                                                    studio
                                                </span>
                                                <span>
                                                    {cinemaSeats.toLocaleString(
                                                        'id-ID',
                                                    )}{' '}
                                                    kursi
                                                </span>
                                            </div>
                                        </button>
                                    );
                                })}
                            </div>
                        )
                    }
                    rightHeader={
                        activeCinema && (
                            <div className="flex flex-wrap items-start justify-between gap-3">
                                <div className="min-w-0 flex-1 space-y-1">
                                    <div className="flex flex-wrap items-center gap-2">
                                        <h2 className="truncate text-base font-bold text-[#23262D]">
                                            {activeCinema.name}
                                        </h2>
                                        <Badge
                                            variant={
                                                activeCinema.is_active
                                                    ? 'blue'
                                                    : 'muted'
                                            }
                                        >
                                            {activeCinema.is_active
                                                ? 'Aktif'
                                                : 'Nonaktif'}
                                        </Badge>
                                        <Badge variant="neutral">
                                            {activeCinema.timezone}
                                        </Badge>
                                    </div>
                                    <p className="truncate text-xs text-[#8A8F98]">
                                        {activeCinema.city}
                                        {activeCinema.address
                                            ? ` · ${activeCinema.address}`
                                            : ''}
                                    </p>
                                </div>

                                <div className="flex flex-wrap items-center gap-1.5">
                                    <Button
                                        variant="outline"
                                        size="sm"
                                        onClick={() =>
                                            openEditCinema(activeCinema)
                                        }
                                    >
                                        Edit Lokasi
                                    </Button>
                                    <Button
                                        variant="ghost"
                                        size="sm"
                                        onClick={() =>
                                            setDeleteTarget({
                                                kind: 'cinema',
                                                item: activeCinema,
                                            })
                                        }
                                        className="text-[#C42D1E] hover:bg-[#FFF5F4] hover:text-[#B83225]"
                                    >
                                        Hapus
                                    </Button>
                                    <Button
                                        variant="primary"
                                        size="sm"
                                        onClick={() =>
                                            openCreateStudio(activeCinema.id)
                                        }
                                    >
                                        + Studio
                                    </Button>
                                </div>
                            </div>
                        )
                    }
                    rightBodyClassName="p-4 sm:p-5"
                    right={
                        activeCinema ? (
                            activeCinema.studios.length === 0 ? (
                                <div className="flex h-full min-h-[240px] flex-col items-center justify-center rounded-[16px] border border-dashed border-[#E6E8EB] bg-[#F8F8F9] px-6 py-10 text-center">
                                    <p className="text-sm font-bold text-[#23262D]">
                                        Belum ada studio di {activeCinema.name}
                                    </p>
                                    <p className="mt-1 max-w-sm text-xs text-[#8A8F98]">
                                        Tambahkan studio dengan template layout
                                        kursi R1–R7 + VIP (132 atau 134 kursi).
                                    </p>
                                    <Button
                                        variant="primary"
                                        size="sm"
                                        className="mt-4"
                                        onClick={() =>
                                            openCreateStudio(activeCinema.id)
                                        }
                                    >
                                        + Tambah Studio Pertama
                                    </Button>
                                </div>
                            ) : (
                                <div className="grid grid-cols-1 gap-3.5 md:grid-cols-2">
                                    {activeCinema.studios.map((studio) => (
                                        <div
                                            key={studio.id}
                                            className="flex flex-col justify-between gap-3 rounded-[16px] border border-[#EEF0F2] bg-[#F8F8F9] p-4 transition-colors hover:border-[#D5D8DD] hover:bg-white"
                                        >
                                            <div className="space-y-2">
                                                <div className="flex flex-wrap items-center justify-between gap-2">
                                                    <div className="flex flex-wrap items-center gap-2">
                                                        <h3 className="text-sm font-bold text-[#23262D]">
                                                            {studio.name}
                                                        </h3>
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
                                                    </div>
                                                    <Badge variant="blue">
                                                        {studio.total_seats}{' '}
                                                        kursi
                                                    </Badge>
                                                </div>

                                                <div className="rounded-[12px] border border-[#EEF0F2] bg-white px-3 py-2 text-[11px] text-[#6B7078]">
                                                    <p className="font-semibold text-[#23262D]">
                                                        Konfigurasi R1–R7 + VIP
                                                    </p>
                                                    <p className="mt-0.5 text-[#8A8F98]">
                                                        R1:{' '}
                                                        {
                                                            studio.r1_seats_per_side
                                                        }
                                                        +
                                                        {
                                                            studio.r1_seats_per_side
                                                        }{' '}
                                                        · R2–R7: 9+9 · VIP: 4+4
                                                    </p>
                                                </div>

                                                <div className="flex flex-wrap items-center gap-2 text-[11px] text-[#8A8F98]">
                                                    <span>
                                                        {studio.showtimes_count}{' '}
                                                        jadwal tayang
                                                    </span>
                                                    {studio.has_locked_layout && (
                                                        <Badge variant="warning">
                                                            Layout terkunci
                                                        </Badge>
                                                    )}
                                                </div>
                                            </div>

                                            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#EEF0F2] pt-3">
                                                <Button
                                                    variant="secondary"
                                                    size="sm"
                                                    onClick={() =>
                                                        setPreviewTarget({
                                                            studio,
                                                            cinema: activeCinema,
                                                        })
                                                    }
                                                >
                                                    Denah Kursi
                                                </Button>

                                                <div className="flex items-center gap-1.5">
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
                                                            setDeleteTarget({
                                                                kind: 'studio',
                                                                item: studio,
                                                                cinemaName:
                                                                    activeCinema.name,
                                                            })
                                                        }
                                                        className="text-[#C42D1E] hover:bg-[#FFF5F4] hover:text-[#B83225]"
                                                    >
                                                        Hapus
                                                    </Button>
                                                </div>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            )
                        ) : null
                    }
                />
            )}

            <CinemaFormModal
                open={cinemaModalOpen}
                onClose={() => setCinemaModalOpen(false)}
                editingCinema={editingCinema}
                timezones={timezones}
            />

            <StudioFormDrawer
                open={studioDrawerOpen}
                onClose={() => setStudioDrawerOpen(false)}
                cinemas={cinemas}
                defaultCinemaId={studioDefaultCinemaId}
                editingStudio={editingStudio}
                onSaved={(cinemaId) => setSelectedCinemaId(cinemaId)}
            />

            <SeatPreviewModal
                open={previewTarget !== null}
                onClose={() => setPreviewTarget(null)}
                studio={previewTarget?.studio ?? null}
                cinema={previewTarget?.cinema ?? null}
            />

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
                footer={
                    <>
                        <Button
                            variant="outline"
                            size="sm"
                            disabled={deleting}
                            onClick={() => setDeleteTarget(null)}
                        >
                            Batal
                        </Button>
                        <Button
                            variant="primary"
                            size="sm"
                            isLoading={deleting}
                            onClick={confirmDelete}
                        >
                            Ya, Hapus
                        </Button>
                    </>
                }
            >
                <p className="text-xs leading-5 text-[#6B7078]">
                    Tindakan ini tidak dapat dibatalkan. Lokasi atau studio yang
                    sudah memiliki jadwal tayang aktif akan otomatis dilindungi
                    oleh sistem.
                </p>
            </Modal>
        </AdminShell>
    );
}
