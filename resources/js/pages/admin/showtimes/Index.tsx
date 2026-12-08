import { Head, Link, router, usePage } from '@inertiajs/react';
import { useMemo, useState } from 'react';
import {
    destroy as destroyShowtime,
    index as showtimesIndex,
} from '@/actions/App/Http/Controllers/Admin/ShowtimeController';
import { AdminShell } from '@/components/admin/AdminShell';
import {
    ShowtimeCalendarView,
    ShowtimeFilterBar,
    ShowtimeFormDrawer,
    ShowtimeTableView,
    type AdminShowtimeItem,
    type ShowtimeFilters,
    type ShowtimePrefill,
    type ShowtimesPageProps,
    type ShowtimeViewMode,
} from '@/components/admin/showtimes';
import { Button, Modal, Tabs, type TabItem } from '@/components/ui';
import { home } from '@/routes';
import type { SharedProps } from '@/types';

const VIEW_TABS: readonly TabItem<ShowtimeViewMode>[] = [
    {
        value: 'calendar',
        label: 'Kalender',
        icon: (
            <svg
                width="14"
                height="14"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
            >
                <rect x="3" y="4" width="18" height="18" rx="2" />
                <path d="M16 2v4M8 2v4M3 10h18" />
            </svg>
        ),
    },
    {
        value: 'table',
        label: 'Tabel',
        icon: (
            <svg
                width="14"
                height="14"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
            >
                <path d="M3 6h18M3 12h18M3 18h18" />
            </svg>
        ),
    },
];

export default function ShowtimesIndex({
    showtimes,
    calendarShowtimes,
    calendarMonth,
    calendarRange,
    cinemas,
    movies,
    filters,
    cleaningBufferMinutes,
    pendingVerificationsCount = 0,
}: ShowtimesPageProps) {
    const { props } = usePage<SharedProps>();
    const pageErrors = props.errors as Record<string, string | undefined>;
    const actionError = pageErrors.showtime;

    const firstCinemaWithStudio = useMemo(
        () => cinemas.find((cinema) => cinema.studios.length > 0) ?? null,
        [cinemas],
    );

    const [viewMode, setViewMode] = useState<ShowtimeViewMode>(() => {
        if (typeof window !== 'undefined') {
            const params = new URLSearchParams(window.location.search);
            const urlView = params.get('view');
            if (urlView === 'table' || urlView === 'calendar') {
                return urlView;
            }
            if (Number(params.get('page') ?? '1') > 1) {
                return 'table';
            }
        }
        return 'calendar';
    });

    const [drawerOpen, setDrawerOpen] = useState(false);
    const [editingShowtime, setEditingShowtime] =
        useState<AdminShowtimeItem | null>(null);
    const [drawerPrefill, setDrawerPrefill] = useState<ShowtimePrefill | null>(
        null,
    );

    const [deleteTarget, setDeleteTarget] = useState<AdminShowtimeItem | null>(
        null,
    );
    const [deleting, setDeleting] = useState(false);

    const [filterValues, setFilterValues] = useState<ShowtimeFilters>(filters);

    const buildQueryParams = (
        nextFilters: ShowtimeFilters,
        nextCalendarMonth = calendarMonth,
        nextView = viewMode,
    ): Record<string, string> => {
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
        if (nextCalendarMonth) {
            query.calendar_month = nextCalendarMonth;
        }
        if (nextView) {
            query.view = nextView;
        }

        return query;
    };

    const applyFilters = (nextFilters: ShowtimeFilters) => {
        setFilterValues(nextFilters);

        const nextCalendarMonth = nextFilters.show_date
            ? nextFilters.show_date.slice(0, 7)
            : calendarMonth;

        router.get(
            showtimesIndex.url({
                query: buildQueryParams(nextFilters, nextCalendarMonth),
            }),
            {},
            {
                preserveState: true,
                preserveScroll: true,
                replace: true,
            },
        );
    };

    const handleNavigateMonth = (targetYearMonth: string) => {
        router.get(
            showtimesIndex.url({
                query: buildQueryParams(filterValues, targetYearMonth),
            }),
            {},
            {
                preserveState: true,
                preserveScroll: true,
                replace: true,
            },
        );
    };

    const handleViewModeChange = (nextView: ShowtimeViewMode) => {
        setViewMode(nextView);

        if (typeof window !== 'undefined') {
            const url = new URL(window.location.href);
            url.searchParams.set('view', nextView);
            window.history.replaceState({}, '', url.toString());
        }
    };

    const openCreateDrawer = (
        mode: 'single' | 'batch' = 'single',
        dateOverride?: string,
    ) => {
        setEditingShowtime(null);
        setDrawerPrefill({
            mode,
            showDate: dateOverride || filterValues.show_date || undefined,
            cinemaId: filterValues.cinema_id
                ? Number(filterValues.cinema_id)
                : undefined,
            movieId: filterValues.movie_id
                ? Number(filterValues.movie_id)
                : undefined,
        });
        setDrawerOpen(true);
    };

    const openEditDrawer = (showtime: AdminShowtimeItem) => {
        setEditingShowtime(showtime);
        setDrawerPrefill(null);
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
            subtitle={`Kelola jadwal via kalender atau tabel dengan jeda bersih +${cleaningBufferMinutes} mnt serta pembuatan massal (batch).`}
            activeNav="showtimes"
            fullHeight
            maxWidth="wide"
            pendingVerificationsCount={pendingVerificationsCount}
            actions={
                <>
                    <Tabs
                        items={VIEW_TABS}
                        value={viewMode}
                        onChange={handleViewModeChange}
                        variant="segmented"
                        size="sm"
                        ariaLabel="Tampilan daftar jadwal"
                    />
                    <Link
                        href={home.url()}
                        className="inline-flex h-9 items-center gap-1.5 rounded-[12px] border border-[var(--border-control)] bg-transparent px-3 text-xs font-medium text-[var(--text-primary)] focus-ring transition-colors hover:border-[var(--border-control-hover)] hover:bg-[var(--bg-subtle)]"
                    >
                        <svg
                            width="14"
                            height="14"
                            viewBox="0 0 24 24"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="2"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            aria-hidden="true"
                        >
                            <path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7-10-7-10-7Z" />
                            <circle cx="12" cy="12" r="3" />
                        </svg>
                        <span>Pratinjau di Situs Pembeli (Read-Only)</span>
                    </Link>
                    <Button
                        variant="outline"
                        size="sm"
                        onClick={() => openCreateDrawer('batch')}
                        disabled={!canCreate}
                    >
                        + Buat Jadwal Batch
                    </Button>
                    <Button
                        variant="primary"
                        size="sm"
                        onClick={() => openCreateDrawer('single')}
                        disabled={!canCreate}
                    >
                        + Tambah Jadwal
                    </Button>
                </>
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

            {viewMode === 'calendar' ? (
                <ShowtimeCalendarView
                    calendarShowtimes={calendarShowtimes}
                    calendarMonth={calendarMonth}
                    calendarRange={calendarRange}
                    filters={filterValues}
                    cleaningBufferMinutes={cleaningBufferMinutes}
                    canCreate={canCreate}
                    onNavigateMonth={handleNavigateMonth}
                    onClearShowDateFilter={() =>
                        applyFilters({ ...filterValues, show_date: '' })
                    }
                    onQuickCreate={(dateString, mode = 'single') =>
                        openCreateDrawer(mode, dateString)
                    }
                    onEdit={openEditDrawer}
                    onDelete={(item) => setDeleteTarget(item)}
                />
            ) : (
                <ShowtimeTableView
                    showtimes={showtimes}
                    cleaningBufferMinutes={cleaningBufferMinutes}
                    canCreate={canCreate}
                    onCreateSingle={() => openCreateDrawer('single')}
                    onCreateBatch={() => openCreateDrawer('batch')}
                    onEdit={openEditDrawer}
                    onDelete={(item) => setDeleteTarget(item)}
                />
            )}

            <ShowtimeFormDrawer
                open={drawerOpen}
                onClose={() => setDrawerOpen(false)}
                editingShowtime={editingShowtime}
                prefill={drawerPrefill}
                cinemas={cinemas}
                movies={movies}
                cleaningBufferMinutes={cleaningBufferMinutes}
                onRequestDelete={(item) => setDeleteTarget(item)}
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
