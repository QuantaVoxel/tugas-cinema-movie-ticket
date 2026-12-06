import { Head, Link, router, usePage } from '@inertiajs/react';
import { useMemo, useState } from 'react';
import {
    destroy as destroyShowtime,
    index as showtimesIndex,
} from '@/actions/App/Http/Controllers/Admin/ShowtimeController';
import { AdminShell } from '@/components/admin/AdminShell';
import {
    ShowtimeFilterBar,
    ShowtimeFormDrawer,
    type AdminShowtimeItem,
    type ShowtimeFilters,
    type ShowtimesPageProps,
} from '@/components/admin/showtimes';
import { Badge, Button, Modal } from '@/components/ui';
import { formatCurrency } from '@/lib/format';
import { cn } from '@/lib/utils';
import type { SharedProps } from '@/types';

export default function ShowtimesIndex({
    showtimes,
    cinemas,
    movies,
    filters,
    cleaningBufferMinutes,
    pendingVerificationsCount = 0,
}: ShowtimesPageProps) {
    const { props } = usePage<SharedProps>();
    const currency = props.currency;
    const pageErrors = props.errors as Record<string, string | undefined>;
    const actionError = pageErrors.showtime;

    const firstCinemaWithStudio = useMemo(
        () => cinemas.find((cinema) => cinema.studios.length > 0) ?? null,
        [cinemas],
    );

    const [drawerOpen, setDrawerOpen] = useState(false);
    const [editingShowtime, setEditingShowtime] =
        useState<AdminShowtimeItem | null>(null);

    const [deleteTarget, setDeleteTarget] = useState<AdminShowtimeItem | null>(
        null,
    );
    const [deleting, setDeleting] = useState(false);

    const [filterValues, setFilterValues] = useState<ShowtimeFilters>(filters);

    const applyFilters = (nextFilters: ShowtimeFilters) => {
        setFilterValues(nextFilters);

        const query: Record<string, string> = {};
        if (nextFilters.cinema_id) {
            query.cinema_id = nextFilters.cinema_id;
        }
        if (nextFilters.movie_id) {
            query.movie_id = nextFilters.movie_id;
        }
        if (nextFilters.show_date) {
            query.show_date = nextFilters.show_date;
        }
        if (nextFilters.status) {
            query.status = nextFilters.status;
        }

        router.get(
            showtimesIndex.url({ query }),
            {},
            {
                preserveState: true,
                preserveScroll: true,
                replace: true,
            },
        );
    };

    const openCreateDrawer = () => {
        setEditingShowtime(null);
        setDrawerOpen(true);
    };

    const openEditDrawer = (showtime: AdminShowtimeItem) => {
        setEditingShowtime(showtime);
        setDrawerOpen(true);
    };

    const confirmDelete = () => {
        if (!deleteTarget) {
            return;
        }

        setDeleting(true);

        router.delete(destroyShowtime.url(deleteTarget.id), {
            preserveScroll: true,
            onSuccess: () => setDeleteTarget(null),
            onFinish: () => setDeleting(false),
        });
    };

    const canCreate = Boolean(firstCinemaWithStudio && movies.length > 0);

    return (
        <AdminShell
            title="Jadwal Tayang"
            subtitle={`Jadwal film per studio dengan tarif Reguler & VIP terpisah serta validasi anti-overlap (+${cleaningBufferMinutes} mnt jeda bersih).`}
            activeNav="showtimes"
            fullHeight
            maxWidth="wide"
            pendingVerificationsCount={pendingVerificationsCount}
            actions={
                <Button
                    variant="primary"
                    size="sm"
                    onClick={openCreateDrawer}
                    disabled={!canCreate}
                >
                    + Tambah Jadwal
                </Button>
            }
            toolbar={
                <ShowtimeFilterBar
                    filters={filterValues}
                    cinemas={cinemas}
                    movies={movies}
                    totalCount={showtimes.total}
                    onApply={applyFilters}
                />
            }
        >
            <Head title="Admin — Jadwal Tayang" />

            {actionError && (
                <div
                    role="alert"
                    className="shrink-0 rounded-[12px] border border-[#E8402F]/25 bg-[#FFF5F4] px-4 py-2.5 text-xs font-medium text-[#B83225]"
                >
                    {actionError}
                </div>
            )}

            <section
                aria-label="Daftar Jadwal Tayang"
                className="flex min-h-0 flex-1 flex-col overflow-hidden rounded-[20px] border border-[#EEF0F2] bg-white shadow-[0_4px_16px_rgba(30,40,60,0.04)]"
            >
                {showtimes.data.length === 0 ? (
                    <div className="flex flex-1 flex-col items-center justify-center p-10 text-center">
                        <p className="text-sm font-bold text-[#23262D]">
                            Tidak ada jadwal tayang ditemukan
                        </p>
                        <p className="mt-1 max-w-md text-xs text-[#8A8F98]">
                            Buat jadwal tayang baru untuk film berstatus Now
                            Playing yang sudah memiliki sinopsis, durasi, dan
                            poster.
                        </p>
                        <Button
                            variant="primary"
                            size="sm"
                            className="mt-4"
                            onClick={openCreateDrawer}
                            disabled={!canCreate}
                        >
                            + Tambah Jadwal
                        </Button>
                    </div>
                ) : (
                    <>
                        <div className="scrollbar-thin min-h-0 flex-1 overflow-auto">
                            <table className="w-full min-w-[780px] border-collapse text-left">
                                <thead className="sticky top-0 z-10 border-b border-[#EEF0F2] bg-[#F8F8F9] text-[11px] font-semibold text-[#6B7078]">
                                    <tr>
                                        <th className="px-4 py-3">Film</th>
                                        <th className="px-4 py-3">
                                            Lokasi &amp; Studio
                                        </th>
                                        <th className="px-4 py-3">
                                            Waktu Tayang
                                        </th>
                                        <th className="px-4 py-3">
                                            Tarif Reguler / VIP
                                        </th>
                                        <th className="px-4 py-3">Status</th>
                                        <th className="px-4 py-3 text-right">
                                            Aksi
                                        </th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-[#EEF0F2] text-xs">
                                    {showtimes.data.map((item) => (
                                        <tr
                                            key={item.id}
                                            className="transition-colors hover:bg-[#F8F8F9]/80"
                                        >
                                            <td className="px-4 py-3">
                                                <div className="flex items-center gap-3">
                                                    <div className="flex h-11 w-8 shrink-0 items-center justify-center overflow-hidden rounded-[8px] bg-[#E8E9EC] text-[10px] font-bold text-[#6B7078]">
                                                        {item.movie
                                                            .poster_url ? (
                                                            <img
                                                                src={
                                                                    item.movie
                                                                        .poster_url
                                                                }
                                                                alt={
                                                                    item.movie
                                                                        .title
                                                                }
                                                                className="h-full w-full object-cover"
                                                            />
                                                        ) : (
                                                            item.movie.title
                                                                .slice(0, 2)
                                                                .toUpperCase()
                                                        )}
                                                    </div>
                                                    <div className="min-w-0">
                                                        <p className="max-w-[200px] truncate font-bold text-[#23262D]">
                                                            {item.movie.title}
                                                        </p>
                                                        {item.movie
                                                            .duration_minutes && (
                                                            <p className="mt-0.5 text-[11px] text-[#8A8F98]">
                                                                {
                                                                    item.movie
                                                                        .duration_minutes
                                                                }{' '}
                                                                mnt +{' '}
                                                                {
                                                                    cleaningBufferMinutes
                                                                }{' '}
                                                                mnt jeda
                                                            </p>
                                                        )}
                                                    </div>
                                                </div>
                                            </td>

                                            <td className="px-4 py-3">
                                                <p className="font-semibold text-[#23262D]">
                                                    {item.studio.cinema.name}
                                                </p>
                                                <p className="mt-0.5 text-[11px] text-[#8A8F98]">
                                                    {item.studio.name} ·{' '}
                                                    {item.studio.total_seats}{' '}
                                                    kursi
                                                </p>
                                            </td>

                                            <td className="px-4 py-3 whitespace-nowrap">
                                                <p className="font-bold text-[#23262D]">
                                                    {item.start_time_local} –{' '}
                                                    {item.end_time_local}
                                                </p>
                                                <p className="mt-0.5 text-[11px] text-[#8A8F98]">
                                                    {item.show_date} ·{' '}
                                                    {item.cinema_timezone}
                                                </p>
                                            </td>

                                            <td className="px-4 py-3 whitespace-nowrap">
                                                <p className="font-semibold text-[#23262D]">
                                                    {formatCurrency(
                                                        item.regular_price,
                                                        currency,
                                                    )}
                                                    <span className="ml-1 text-[10px] font-normal text-[#8A8F98]">
                                                        Reg
                                                    </span>
                                                </p>
                                                <p className="mt-0.5 text-[11px] text-[#6B7078]">
                                                    {formatCurrency(
                                                        item.vip_price,
                                                        currency,
                                                    )}
                                                    <span className="ml-1 text-[10px] text-[#8A8F98]">
                                                        VIP
                                                    </span>
                                                </p>
                                            </td>

                                            <td className="px-4 py-3">
                                                <div className="flex flex-wrap items-center gap-1.5">
                                                    <Badge
                                                        variant={
                                                            item.status ===
                                                            'active'
                                                                ? 'blue'
                                                                : 'muted'
                                                        }
                                                    >
                                                        {item.status ===
                                                        'active'
                                                            ? 'Aktif'
                                                            : 'Dibatalkan'}
                                                    </Badge>
                                                    {item.locked_seats_count >
                                                        0 && (
                                                        <Badge variant="red">
                                                            {
                                                                item.locked_seats_count
                                                            }{' '}
                                                            kursi
                                                        </Badge>
                                                    )}
                                                </div>
                                            </td>

                                            <td className="px-4 py-3 text-right whitespace-nowrap">
                                                <div className="inline-flex items-center gap-1.5">
                                                    <Button
                                                        variant="outline"
                                                        size="sm"
                                                        onClick={() =>
                                                            openEditDrawer(item)
                                                        }
                                                    >
                                                        Edit
                                                    </Button>
                                                    <Button
                                                        variant="ghost"
                                                        size="sm"
                                                        disabled={
                                                            !item.can_delete
                                                        }
                                                        title={
                                                            item.can_delete
                                                                ? 'Hapus jadwal tayang'
                                                                : 'Jadwal memiliki kursi terkunci atau riwayat transaksi'
                                                        }
                                                        onClick={() =>
                                                            setDeleteTarget(
                                                                item,
                                                            )
                                                        }
                                                        className={cn(
                                                            item.can_delete &&
                                                                'text-[#C42D1E] hover:bg-[#FFF5F4] hover:text-[#B83225]',
                                                        )}
                                                    >
                                                        Hapus
                                                    </Button>
                                                </div>
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>

                        <footer className="flex shrink-0 flex-wrap items-center justify-between gap-3 border-t border-[#EEF0F2] bg-[#F8F8F9] px-4 py-2.5 sm:px-5">
                            <p className="text-xs text-[#6B7078]">
                                Menampilkan{' '}
                                <strong className="text-[#23262D]">
                                    {showtimes.data.length}
                                </strong>{' '}
                                dari{' '}
                                <strong className="text-[#23262D]">
                                    {showtimes.total}
                                </strong>{' '}
                                jadwal tayang
                            </p>

                            {showtimes.last_page > 1 && (
                                <nav
                                    aria-label="Navigasi halaman jadwal"
                                    className="flex flex-wrap items-center gap-1"
                                >
                                    {showtimes.links.map((link, index) =>
                                        link.url ? (
                                            <Link
                                                key={`${link.label}-${index}`}
                                                href={link.url}
                                                preserveScroll
                                                className={cn(
                                                    'inline-flex h-8 min-w-8 items-center justify-center rounded-[10px] px-2.5 text-xs font-medium transition-colors',
                                                    link.active
                                                        ? 'bg-[#E8402F] text-white'
                                                        : 'bg-white text-[#23262D] hover:bg-[#E8E9EC]',
                                                )}
                                            >
                                                {link.label
                                                    .replace('&laquo;', '«')
                                                    .replace('&raquo;', '»')}
                                            </Link>
                                        ) : (
                                            <span
                                                key={`${link.label}-${index}`}
                                                className="inline-flex h-8 min-w-8 items-center justify-center rounded-[10px] px-2.5 text-xs text-[#A9ADB5]"
                                            >
                                                {link.label
                                                    .replace('&laquo;', '«')
                                                    .replace('&raquo;', '»')}
                                            </span>
                                        ),
                                    )}
                                </nav>
                            )}
                        </footer>
                    </>
                )}
            </section>

            <ShowtimeFormDrawer
                open={drawerOpen}
                onClose={() => setDrawerOpen(false)}
                editingShowtime={editingShowtime}
                cinemas={cinemas}
                movies={movies}
                cleaningBufferMinutes={cleaningBufferMinutes}
            />

            <Modal
                open={deleteTarget !== null}
                onClose={() => !deleting && setDeleteTarget(null)}
                title="Hapus Jadwal Tayang?"
                description={
                    deleteTarget
                        ? `Jadwal "${deleteTarget.movie.title}" di ${deleteTarget.studio.cinema.name} · ${deleteTarget.studio.name} (${deleteTarget.show_date} ${deleteTarget.start_time_local}) akan dihapus permanen.`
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
                    Jadwal yang sudah memiliki kursi terkunci atau riwayat
                    transaksi tidak dapat dihapus permanen.
                </p>
            </Modal>
        </AdminShell>
    );
}
