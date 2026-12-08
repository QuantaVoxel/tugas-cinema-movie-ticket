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
import { home } from '@/routes';
import type { SharedProps } from '@/types';

function SeatAvailabilityMeter({
    lockedSeats,
    totalSeats,
    isCancelled,
}: {
    lockedSeats: number;
    totalSeats: number;
    isCancelled: boolean;
}) {
    const safeTotal = Math.max(0, totalSeats);
    const availableSeats = Math.max(0, safeTotal - lockedSeats);
    const occupancyRatio =
        safeTotal > 0
            ? Math.min(100, Math.round((lockedSeats / safeTotal) * 100))
            : 0;

    const fillClass = isCancelled
        ? 'bg-[var(--text-faint)]'
        : occupancyRatio >= 85
          ? 'bg-[var(--status-danger-text)]'
          : occupancyRatio >= 50
            ? 'bg-[var(--status-warning-text)]'
            : 'bg-[var(--accent-secondary-ink)]';

    return (
        <div className="min-w-[138px] space-y-1">
            <div className="flex items-center justify-between gap-2 text-[11px]">
                <span className="font-mono font-semibold text-[var(--text-primary)] tabular-nums">
                    {availableSeats}/{safeTotal}
                </span>
                <span className="text-[var(--text-muted)]">tersedia</span>
            </div>
            <div
                className="h-1.5 w-full overflow-hidden rounded-full bg-[var(--bg-subtle)]"
                role="progressbar"
                aria-valuenow={lockedSeats}
                aria-valuemin={0}
                aria-valuemax={safeTotal}
                aria-label={`${lockedSeats} dari ${safeTotal} kursi terisi`}
            >
                <div
                    className={cn(
                        'h-full rounded-full transition-all duration-200',
                        fillClass,
                    )}
                    style={{ width: `${occupancyRatio}%` }}
                />
            </div>
        </div>
    );
}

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
                <div className="flex flex-wrap items-center gap-2">
                    <Link
                        href={home.url()}
                        className="inline-flex h-9 items-center justify-center rounded-[10px] border border-[var(--border-control)] bg-[var(--bg-surface)] px-3 text-xs font-medium text-[var(--text-primary)] focus-ring transition-colors hover:border-[var(--border-control-hover)] hover:bg-[var(--bg-elevated)]"
                    >
                        Pratinjau Situs Pembeli
                    </Link>
                    <Button
                        variant="primary"
                        size="sm"
                        onClick={openCreateDrawer}
                        disabled={!canCreate}
                    >
                        + Tambah Jadwal
                    </Button>
                </div>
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
                    className="shrink-0 rounded-[12px] border border-[var(--status-danger-border)] bg-[var(--status-danger-bg)] px-4 py-2.5 text-xs font-medium text-[var(--status-danger-text)]"
                >
                    {actionError}
                </div>
            )}

            <section
                aria-label="Daftar Jadwal Tayang"
                className="flex min-h-0 flex-1 flex-col overflow-hidden rounded-[20px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] shadow-[var(--shadow-card)]"
            >
                {showtimes.data.length === 0 ? (
                    <div className="flex flex-1 flex-col items-center justify-center p-10 text-center">
                        <p className="font-display text-sm font-bold text-[var(--text-primary)]">
                            Tidak ada jadwal tayang ditemukan
                        </p>
                        <p className="mt-1 max-w-md text-xs leading-relaxed text-[var(--text-muted)]">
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
                        {/* Mobile Card List (< md) — tanpa tabel terpotong */}
                        <div className="scrollbar-thin min-h-0 flex-1 divide-y divide-[var(--border-subtle)] overflow-y-auto md:hidden">
                            {showtimes.data.map((item) => {
                                const isActive = item.status === 'active';

                                return (
                                    <article
                                        key={item.id}
                                        className="space-y-3 p-4 transition-colors hover:bg-[var(--bg-elevated)]/60"
                                    >
                                        <div className="flex items-start gap-3">
                                            <div className="flex h-14 w-10 shrink-0 items-center justify-center overflow-hidden rounded-[8px] border border-[var(--border-subtle)] bg-[var(--bg-subtle)] text-[10px] font-bold text-[var(--text-muted)]">
                                                {item.movie.poster_url ? (
                                                    <img
                                                        src={
                                                            item.movie
                                                                .poster_url
                                                        }
                                                        alt={item.movie.title}
                                                        className="h-full w-full object-cover"
                                                    />
                                                ) : (
                                                    item.movie.title
                                                        .slice(0, 2)
                                                        .toUpperCase()
                                                )}
                                            </div>

                                            <div className="min-w-0 flex-1 space-y-1">
                                                <div className="flex items-start justify-between gap-2">
                                                    <h2 className="truncate font-display text-sm font-bold text-[var(--text-primary)]">
                                                        {item.movie.title}
                                                    </h2>
                                                    <Badge
                                                        variant={
                                                            isActive
                                                                ? 'info'
                                                                : 'muted'
                                                        }
                                                        className="shrink-0"
                                                    >
                                                        {isActive
                                                            ? 'Aktif'
                                                            : 'Dibatalkan'}
                                                    </Badge>
                                                </div>

                                                <p className="truncate text-xs text-[var(--text-secondary)]">
                                                    {item.studio.cinema.name} ·{' '}
                                                    {item.studio.name}
                                                </p>

                                                <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 font-mono text-[11px] text-[var(--text-muted)] tabular-nums">
                                                    <span className="font-semibold text-[var(--text-primary)]">
                                                        {item.start_time_local}{' '}
                                                        – {item.end_time_local}
                                                    </span>
                                                    <span>·</span>
                                                    <span>
                                                        {item.show_date}
                                                    </span>
                                                    <span>·</span>
                                                    <span>
                                                        {item.cinema_timezone}
                                                    </span>
                                                </div>
                                            </div>
                                        </div>

                                        <div className="grid grid-cols-2 gap-2.5 rounded-[14px] border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-3">
                                            <div>
                                                <p className="text-[10px] font-medium text-[var(--text-muted)]">
                                                    Tarif Reguler / VIP
                                                </p>
                                                <p className="mt-0.5 font-mono text-xs font-bold text-[var(--text-primary)] tabular-nums">
                                                    {formatCurrency(
                                                        item.regular_price,
                                                        currency,
                                                    )}{' '}
                                                    <span className="font-sans text-[10px] font-normal text-[var(--text-muted)]">
                                                        Reg
                                                    </span>
                                                </p>
                                                <p className="font-mono text-[11px] text-[var(--text-secondary)] tabular-nums">
                                                    {formatCurrency(
                                                        item.vip_price,
                                                        currency,
                                                    )}{' '}
                                                    <span className="font-sans text-[10px] text-[var(--text-muted)]">
                                                        VIP
                                                    </span>
                                                </p>
                                            </div>

                                            <div className="flex flex-col justify-center">
                                                <SeatAvailabilityMeter
                                                    lockedSeats={
                                                        item.locked_seats_count
                                                    }
                                                    totalSeats={
                                                        item.studio.total_seats
                                                    }
                                                    isCancelled={!isActive}
                                                />
                                                {item.locked_seats_count >
                                                    0 && (
                                                    <p className="mt-1 font-mono text-[10px] font-semibold text-[var(--status-danger-text)] tabular-nums">
                                                        {
                                                            item.locked_seats_count
                                                        }{' '}
                                                        kursi terkunci
                                                    </p>
                                                )}
                                            </div>
                                        </div>

                                        <div className="flex items-center justify-end gap-2">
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
                                                disabled={!item.can_delete}
                                                title={
                                                    item.can_delete
                                                        ? 'Hapus jadwal tayang'
                                                        : 'Jadwal memiliki kursi terkunci atau riwayat transaksi'
                                                }
                                                onClick={() =>
                                                    setDeleteTarget(item)
                                                }
                                                className={cn(
                                                    item.can_delete &&
                                                        'text-[var(--status-danger-text)] hover:bg-[var(--status-danger-bg)] hover:text-[var(--status-danger-text)]',
                                                )}
                                            >
                                                Hapus
                                            </Button>
                                        </div>
                                    </article>
                                );
                            })}
                        </div>

                        {/* Desktop Table (>= md) */}
                        <div className="hidden scrollbar-thin min-h-0 flex-1 overflow-auto md:block">
                            <table className="w-full min-w-[780px] border-collapse text-left">
                                <thead className="sticky top-0 z-10 border-b border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[11px] font-semibold text-[var(--text-muted)]">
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
                                        <th className="px-4 py-3">
                                            Status &amp; Kursi
                                        </th>
                                        <th className="px-4 py-3 text-right">
                                            Aksi
                                        </th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-[var(--border-subtle)] text-xs">
                                    {showtimes.data.map((item) => {
                                        const isActive =
                                            item.status === 'active';

                                        return (
                                            <tr
                                                key={item.id}
                                                className="transition-colors hover:bg-[var(--bg-elevated)]/65"
                                            >
                                                <td className="px-4 py-3">
                                                    <div className="flex items-center gap-3">
                                                        <div className="flex h-11 w-8 shrink-0 items-center justify-center overflow-hidden rounded-[8px] border border-[var(--border-subtle)] bg-[var(--bg-subtle)] text-[10px] font-bold text-[var(--text-muted)]">
                                                            {item.movie
                                                                .poster_url ? (
                                                                <img
                                                                    src={
                                                                        item
                                                                            .movie
                                                                            .poster_url
                                                                    }
                                                                    alt={
                                                                        item
                                                                            .movie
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
                                                            <p className="max-w-[200px] truncate font-display font-bold text-[var(--text-primary)]">
                                                                {
                                                                    item.movie
                                                                        .title
                                                                }
                                                            </p>
                                                            {item.movie
                                                                .duration_minutes && (
                                                                <p className="mt-0.5 font-mono text-[11px] text-[var(--text-muted)] tabular-nums">
                                                                    {
                                                                        item
                                                                            .movie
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
                                                    <p className="font-semibold text-[var(--text-primary)]">
                                                        {
                                                            item.studio.cinema
                                                                .name
                                                        }
                                                    </p>
                                                    <p className="mt-0.5 text-[11px] text-[var(--text-muted)]">
                                                        {item.studio.name} ·{' '}
                                                        <span className="font-mono tabular-nums">
                                                            {
                                                                item.studio
                                                                    .total_seats
                                                            }
                                                        </span>{' '}
                                                        kursi
                                                    </p>
                                                </td>

                                                <td className="px-4 py-3 whitespace-nowrap">
                                                    <p className="font-mono font-bold text-[var(--text-primary)] tabular-nums">
                                                        {item.start_time_local}{' '}
                                                        – {item.end_time_local}
                                                    </p>
                                                    <p className="mt-0.5 font-mono text-[11px] text-[var(--text-muted)] tabular-nums">
                                                        {item.show_date} ·{' '}
                                                        {item.cinema_timezone}
                                                    </p>
                                                </td>

                                                <td className="px-4 py-3 whitespace-nowrap">
                                                    <p className="font-mono font-semibold text-[var(--text-primary)] tabular-nums">
                                                        {formatCurrency(
                                                            item.regular_price,
                                                            currency,
                                                        )}
                                                        <span className="ml-1 font-sans text-[10px] font-normal text-[var(--text-muted)]">
                                                            Reg
                                                        </span>
                                                    </p>
                                                    <p className="mt-0.5 font-mono text-[11px] text-[var(--text-secondary)] tabular-nums">
                                                        {formatCurrency(
                                                            item.vip_price,
                                                            currency,
                                                        )}
                                                        <span className="ml-1 font-sans text-[10px] text-[var(--text-muted)]">
                                                            VIP
                                                        </span>
                                                    </p>
                                                </td>

                                                <td className="px-4 py-3">
                                                    <div className="space-y-2">
                                                        <div className="flex flex-wrap items-center gap-1.5">
                                                            <Badge
                                                                variant={
                                                                    isActive
                                                                        ? 'info'
                                                                        : 'muted'
                                                                }
                                                            >
                                                                {isActive
                                                                    ? 'Aktif'
                                                                    : 'Dibatalkan'}
                                                            </Badge>
                                                            {item.locked_seats_count >
                                                                0 && (
                                                                <Badge
                                                                    variant="red"
                                                                    className="font-mono tabular-nums"
                                                                >
                                                                    {
                                                                        item.locked_seats_count
                                                                    }{' '}
                                                                    terkunci
                                                                </Badge>
                                                            )}
                                                        </div>
                                                        <SeatAvailabilityMeter
                                                            lockedSeats={
                                                                item.locked_seats_count
                                                            }
                                                            totalSeats={
                                                                item.studio
                                                                    .total_seats
                                                            }
                                                            isCancelled={
                                                                !isActive
                                                            }
                                                        />
                                                    </div>
                                                </td>

                                                <td className="px-4 py-3 text-right whitespace-nowrap">
                                                    <div className="inline-flex items-center gap-1.5">
                                                        <Button
                                                            variant="outline"
                                                            size="sm"
                                                            onClick={() =>
                                                                openEditDrawer(
                                                                    item,
                                                                )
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
                                                                    'text-[var(--status-danger-text)] hover:bg-[var(--status-danger-bg)] hover:text-[var(--status-danger-text)]',
                                                            )}
                                                        >
                                                            Hapus
                                                        </Button>
                                                    </div>
                                                </td>
                                            </tr>
                                        );
                                    })}
                                </tbody>
                            </table>
                        </div>

                        <footer className="flex shrink-0 flex-wrap items-center justify-between gap-3 border-t border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-4 py-2.5 sm:px-5">
                            <p className="text-xs text-[var(--text-muted)] tabular-nums">
                                Menampilkan{' '}
                                <strong className="font-semibold text-[var(--text-primary)]">
                                    {showtimes.data.length}
                                </strong>{' '}
                                dari{' '}
                                <strong className="font-semibold text-[var(--text-primary)]">
                                    {showtimes.total}
                                </strong>{' '}
                                jadwal tayang
                            </p>

                            {showtimes.last_page > 1 && (
                                <nav
                                    aria-label="Navigasi halaman jadwal"
                                    className="flex flex-wrap items-center gap-1.5"
                                >
                                    {showtimes.links.map((link, index) =>
                                        link.url ? (
                                            <Link
                                                key={`${link.label}-${index}`}
                                                href={link.url}
                                                preserveScroll
                                                className={cn(
                                                    'inline-flex h-8 min-w-8 items-center justify-center rounded-[10px] px-2.5 text-xs font-medium tabular-nums focus-ring transition-colors',
                                                    link.active
                                                        ? 'bg-[var(--accent-secondary)] font-semibold text-[var(--text-on-accent)] shadow-[0_4px_12px_var(--accent-secondary-glow)]'
                                                        : 'border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:border-[var(--border-control)] hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)]',
                                                )}
                                            >
                                                {link.label
                                                    .replace('&laquo;', '«')
                                                    .replace('&raquo;', '»')}
                                            </Link>
                                        ) : (
                                            <span
                                                key={`${link.label}-${index}`}
                                                className="inline-flex h-8 min-w-8 items-center justify-center rounded-[10px] px-2.5 text-xs text-[var(--text-faint)] opacity-55"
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
                <p className="text-xs leading-5 text-[var(--text-secondary)]">
                    Jadwal yang sudah memiliki kursi terkunci atau riwayat
                    transaksi tidak dapat dihapus permanen.
                </p>
            </Modal>
        </AdminShell>
    );
}
