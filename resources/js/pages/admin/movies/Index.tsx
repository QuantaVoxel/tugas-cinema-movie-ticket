import { Head, Link, router } from '@inertiajs/react';
import { useState, type FormEvent } from 'react';
import {
    destroy,
    index,
} from '@/actions/App/Http/Controllers/Admin/MovieController';
import { AdminShell } from '@/components/admin/AdminShell';
import { MovieFormModal, type SelectOption } from '@/components/admin/movies';
import { TrailerModal } from '@/components/cinema/TrailerModal';
import {
    Badge,
    Button,
    Card,
    CardContent,
    Input,
    Modal,
    Select,
    type BadgeVariant,
} from '@/components/ui';
import { cn } from '@/lib/utils';
import type { Movie, MovieSource, MovieStatus, PaginatedData } from '@/types';

interface AdminMovieRow extends Movie {
    casts_count: number;
    showtimes_count: number;
}

interface IndexProps {
    movies: PaginatedData<AdminMovieRow>;
    filters: {
        search: string;
        status: string;
        source: string;
    };
    stats: {
        total: number;
        now_playing: number;
        coming_soon: number;
        draft: number;
    };
    statusOptions: SelectOption[];
    sourceOptions: SelectOption[];
}

const STATUS_BADGE_MAP: Record<
    MovieStatus,
    { label: string; variant: BadgeVariant }
> = {
    now_playing: { label: 'Now Playing', variant: 'info' },
    coming_soon: { label: 'Coming Soon', variant: 'warning' },
    draft: { label: 'Draft', variant: 'neutral' },
    archived: { label: 'Archived', variant: 'muted' },
};

const SOURCE_BADGE_MAP: Record<
    MovieSource,
    { label: string; variant: BadgeVariant }
> = {
    kinocheck: { label: 'KinoCheck', variant: 'info' },
    manual: { label: 'Manual', variant: 'muted' },
};

type WizardModalState =
    | { open: false; movie: null }
    | { open: true; movie: AdminMovieRow | null };

export default function AdminMoviesIndex({
    movies,
    filters,
    stats,
    statusOptions,
    sourceOptions,
}: IndexProps) {
    const [search, setSearch] = useState(filters.search);
    const [status, setStatus] = useState(filters.status);
    const [source, setSource] = useState(filters.source);
    const [wizardModal, setWizardModal] = useState<WizardModalState>({
        open: false,
        movie: null,
    });
    const [trailerTarget, setTrailerTarget] = useState<AdminMovieRow | null>(
        null,
    );
    const [deleteTarget, setDeleteTarget] = useState<AdminMovieRow | null>(
        null,
    );
    const [deleting, setDeleting] = useState(false);

    const openCreateModal = () => {
        setWizardModal({ open: true, movie: null });
    };

    const openEditModal = (movie: AdminMovieRow) => {
        setWizardModal({ open: true, movie });
    };

    const closeWizardModal = () => {
        setWizardModal({ open: false, movie: null });
    };

    const applyFilters = (next: {
        search?: string;
        status?: string;
        source?: string;
    }) => {
        const query: Record<string, string> = {};
        const nextSearch = (next.search ?? search).trim();
        const nextStatus = next.status ?? status;
        const nextSource = next.source ?? source;

        if (nextSearch !== '') {
            query.search = nextSearch;
        }
        if (nextStatus !== '') {
            query.status = nextStatus;
        }
        if (nextSource !== '') {
            query.source = nextSource;
        }

        router.get(
            index.url({ query }),
            {},
            { preserveState: true, replace: true },
        );
    };

    const handleSearchSubmit = (event: FormEvent) => {
        event.preventDefault();
        applyFilters({ search });
    };

    const handleQuickStatusFilter = (nextStatus: string) => {
        setStatus(nextStatus);
        applyFilters({ status: nextStatus });
    };

    const handleResetFilters = () => {
        setSearch('');
        setStatus('');
        setSource('');
        router.get(index.url(), {}, { preserveState: true, replace: true });
    };

    const handleConfirmDelete = () => {
        if (!deleteTarget) {
            return;
        }

        setDeleting(true);
        router.delete(destroy.url(deleteTarget.id), {
            preserveScroll: true,
            onFinish: () => {
                setDeleting(false);
                setDeleteTarget(null);
            },
        });
    };

    const hasActiveFilters = Boolean(
        filters.search || filters.status || filters.source,
    );

    const statButtons: Array<{
        key: string;
        label: string;
        value: number;
        accentClass: string;
    }> = [
        {
            key: '',
            label: 'Total Film',
            value: stats.total,
            accentClass: 'text-[var(--text-primary)]',
        },
        {
            key: 'now_playing',
            label: 'Now Playing',
            value: stats.now_playing,
            accentClass: 'text-[var(--accent-secondary-ink)]',
        },
        {
            key: 'coming_soon',
            label: 'Coming Soon',
            value: stats.coming_soon,
            accentClass: 'text-[var(--status-warning-text)]',
        },
        {
            key: 'draft',
            label: 'Draft',
            value: stats.draft,
            accentClass: 'text-[var(--text-muted)]',
        },
    ];

    const filterToolbar = (
        <div className="flex flex-col gap-3 xl:flex-row xl:items-center xl:justify-between">
            {/* Ringkasan Statistik Ringkas + Filter Cepat Status */}
            <div className="flex flex-wrap items-center gap-1.5">
                {statButtons.map((item) => {
                    const isActive = status === item.key;
                    return (
                        <button
                            key={item.key || 'all'}
                            type="button"
                            aria-pressed={isActive}
                            onClick={() => handleQuickStatusFilter(item.key)}
                            className={cn(
                                'inline-flex cursor-pointer items-center gap-2 rounded-[10px] border px-3 py-1.5 text-xs focus-ring transition-colors',
                                isActive
                                    ? 'border-[var(--accent-secondary-ink)] bg-[var(--accent-secondary-soft)] font-semibold text-[var(--text-primary)]'
                                    : 'border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[var(--text-secondary)] hover:border-[var(--border-control)] hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)]',
                            )}
                        >
                            <span>{item.label}</span>
                            <span
                                className={cn(
                                    'rounded-full border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-1.5 py-0.5 font-mono text-[11px] font-bold tabular-nums',
                                    item.accentClass,
                                )}
                            >
                                {item.value}
                            </span>
                        </button>
                    );
                })}
            </div>

            {/* Pencarian & Filter */}
            <form
                onSubmit={handleSearchSubmit}
                className="flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-center"
            >
                <Input
                    aria-label="Cari film"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder="Cari judul atau KinoCheck ID..."
                    containerClassName="w-full sm:w-60"
                    className="h-9 text-xs"
                />
                <div className="grid grid-cols-2 gap-2 sm:flex sm:items-center">
                    <Select
                        aria-label="Filter status"
                        value={status}
                        onChange={(e) => {
                            const nextStatus = e.target.value;
                            setStatus(nextStatus);
                            applyFilters({ status: nextStatus });
                        }}
                        containerClassName="w-full sm:w-36"
                        className="h-9 text-xs"
                    >
                        <option value="">Semua Status</option>
                        {statusOptions.map((opt) => (
                            <option key={opt.value} value={opt.value}>
                                {opt.label}
                            </option>
                        ))}
                    </Select>
                    <Select
                        aria-label="Filter sumber"
                        value={source}
                        onChange={(e) => {
                            const nextSource = e.target.value;
                            setSource(nextSource);
                            applyFilters({ source: nextSource });
                        }}
                        containerClassName="w-full sm:w-36"
                        className="h-9 text-xs"
                    >
                        <option value="">Semua Sumber</option>
                        {sourceOptions.map((opt) => (
                            <option key={opt.value} value={opt.value}>
                                {opt.label}
                            </option>
                        ))}
                    </Select>
                </div>
                <div className="flex items-center gap-2">
                    <Button type="submit" variant="secondary" size="sm">
                        Cari
                    </Button>
                    {hasActiveFilters && (
                        <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            onClick={handleResetFilters}
                        >
                            Reset
                        </Button>
                    )}
                </div>
            </form>
        </div>
    );

    return (
        <AdminShell
            title="Manajemen Film"
            subtitle="Kelola katalog film lokal, impor KinoCheck API, atau tambah/edit langsung lewat modal 3 langkah."
            activeNav="movies"
            compact
            maxWidth="wide"
            toolbar={filterToolbar}
            actions={
                <Button
                    type="button"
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
                    Tambah Film
                </Button>
            }
        >
            <Head title="Manajemen Film — Admin" />

            {/* Daftar Film Padat & Jelas */}
            {movies.data.length === 0 ? (
                <Card>
                    <CardContent className="flex flex-col items-center justify-center px-6 py-12 text-center">
                        <div className="flex h-12 w-12 items-center justify-center rounded-[14px] border border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[var(--text-muted)]">
                            <svg
                                width="22"
                                height="22"
                                viewBox="0 0 24 24"
                                fill="none"
                                stroke="currentColor"
                                strokeWidth="1.75"
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                aria-hidden="true"
                            >
                                <circle cx="12" cy="12" r="9" />
                                <circle cx="12" cy="8" r="1.25" />
                                <circle cx="16" cy="12" r="1.25" />
                                <circle cx="12" cy="16" r="1.25" />
                                <circle cx="8" cy="12" r="1.25" />
                            </svg>
                        </div>
                        <h2 className="mt-3.5 font-display text-base font-bold text-[var(--text-primary)]">
                            {hasActiveFilters
                                ? 'Tidak ada film sesuai filter'
                                : 'Belum ada film ditemukan'}
                        </h2>
                        <p className="mt-1 max-w-md text-xs leading-5 text-[var(--text-muted)]">
                            {hasActiveFilters
                                ? 'Coba ubah kata kunci pencarian atau reset filter untuk melihat seluruh katalog film.'
                                : 'Tambahkan film baru lewat modal 3 langkah dengan pencarian KinoCheck API atau Input Manual.'}
                        </p>
                        {hasActiveFilters ? (
                            <Button
                                type="button"
                                variant="outline"
                                size="sm"
                                onClick={handleResetFilters}
                                className="mt-4"
                            >
                                Reset Filter
                            </Button>
                        ) : (
                            <Button
                                type="button"
                                variant="primary"
                                size="sm"
                                onClick={openCreateModal}
                                className="mt-4"
                            >
                                Tambah Film Pertama
                            </Button>
                        )}
                    </CardContent>
                </Card>
            ) : (
                <div className="space-y-3">
                    <div className="overflow-hidden rounded-[20px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] shadow-[var(--shadow-card)]">
                        <div className="divide-y divide-[var(--border-subtle)]">
                            {movies.data.map((movie) => {
                                const statusMeta =
                                    STATUS_BADGE_MAP[movie.status];
                                const sourceMeta =
                                    SOURCE_BADGE_MAP[movie.source];
                                const hasSynopsis = Boolean(
                                    movie.synopsis?.trim(),
                                );
                                const hasDuration =
                                    (movie.duration_minutes ?? 0) > 0;
                                const hasPoster = Boolean(
                                    movie.poster_path ||
                                    movie.trailer_thumbnail_url?.trim(),
                                );
                                const hasCast = movie.casts_count > 0;
                                const readinessCount = [
                                    hasSynopsis,
                                    hasDuration,
                                    hasPoster,
                                    hasCast,
                                ].filter(Boolean).length;
                                const isReadyForPublish =
                                    hasSynopsis && hasDuration && hasPoster;

                                return (
                                    <div
                                        key={movie.id}
                                        className="flex flex-col gap-3 px-4 py-3.5 transition-colors hover:bg-[var(--bg-elevated)]/70 sm:flex-row sm:items-center sm:justify-between sm:px-5"
                                    >
                                        <div className="flex min-w-0 items-center gap-3.5">
                                            <div className="relative h-16 w-11 shrink-0 overflow-hidden rounded-[10px] border border-[var(--border-subtle)] bg-[var(--bg-subtle)]">
                                                {movie.poster_url ? (
                                                    <img
                                                        src={movie.poster_url}
                                                        alt={`Poster ${movie.title}`}
                                                        className="h-full w-full object-cover"
                                                    />
                                                ) : (
                                                    <div className="flex h-full w-full flex-col items-center justify-center px-1 text-center text-[9px] leading-tight text-[var(--text-muted)]">
                                                        <span>Tanpa</span>
                                                        <span>Poster</span>
                                                    </div>
                                                )}
                                            </div>

                                            <div className="min-w-0 space-y-1">
                                                <div className="flex flex-wrap items-center gap-1.5">
                                                    <h2 className="truncate font-display text-sm font-bold text-[var(--text-primary)]">
                                                        {movie.title}
                                                    </h2>
                                                    {movie.release_year && (
                                                        <span className="font-mono text-xs font-medium text-[var(--text-muted)] tabular-nums">
                                                            (
                                                            {movie.release_year}
                                                            )
                                                        </span>
                                                    )}
                                                    <Badge
                                                        variant={
                                                            statusMeta.variant
                                                        }
                                                    >
                                                        {statusMeta.label}
                                                    </Badge>
                                                    <Badge
                                                        variant={
                                                            sourceMeta.variant
                                                        }
                                                    >
                                                        {sourceMeta.label}
                                                    </Badge>
                                                    {!isReadyForPublish ? (
                                                        <Badge
                                                            variant="warning"
                                                            className="font-mono tabular-nums"
                                                        >
                                                            {readinessCount}/4
                                                            Atribut
                                                        </Badge>
                                                    ) : (
                                                        <Badge
                                                            variant="success"
                                                            className="font-mono tabular-nums"
                                                        >
                                                            {readinessCount}/4
                                                            Siap
                                                        </Badge>
                                                    )}
                                                </div>

                                                <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-[var(--text-secondary)]">
                                                    <span className="tabular-nums">
                                                        {movie.duration_minutes
                                                            ? `${movie.duration_minutes} mnt`
                                                            : 'Durasi kosong'}
                                                    </span>
                                                    <span
                                                        aria-hidden="true"
                                                        className="text-[var(--text-faint)]"
                                                    >
                                                        ·
                                                    </span>
                                                    <span className="tabular-nums">
                                                        {movie.casts_count}{' '}
                                                        pemeran
                                                    </span>
                                                    <span
                                                        aria-hidden="true"
                                                        className="text-[var(--text-faint)]"
                                                    >
                                                        ·
                                                    </span>
                                                    <span className="tabular-nums">
                                                        {movie.showtimes_count}{' '}
                                                        jadwal
                                                    </span>
                                                    {movie.genres.length >
                                                        0 && (
                                                        <>
                                                            <span
                                                                aria-hidden="true"
                                                                className="text-[var(--text-faint)]"
                                                            >
                                                                ·
                                                            </span>
                                                            <span className="truncate text-[var(--text-muted)]">
                                                                {movie.genres
                                                                    .slice(0, 3)
                                                                    .join(', ')}
                                                            </span>
                                                        </>
                                                    )}
                                                </div>
                                            </div>
                                        </div>

                                        <div className="flex flex-wrap items-center gap-1.5 sm:shrink-0">
                                            {movie.trailer_youtube_id && (
                                                <Button
                                                    type="button"
                                                    variant="outline"
                                                    size="sm"
                                                    onClick={() =>
                                                        setTrailerTarget(movie)
                                                    }
                                                >
                                                    Trailer
                                                </Button>
                                            )}
                                            <Button
                                                type="button"
                                                variant="secondary"
                                                size="sm"
                                                onClick={() =>
                                                    openEditModal(movie)
                                                }
                                            >
                                                Edit
                                            </Button>
                                            <Button
                                                type="button"
                                                variant="ghost"
                                                size="sm"
                                                disabled={
                                                    movie.showtimes_count > 0
                                                }
                                                aria-label={
                                                    movie.showtimes_count > 0
                                                        ? `Hapus ${movie.title} dinonaktifkan karena memiliki jadwal tayang`
                                                        : `Hapus ${movie.title}`
                                                }
                                                onClick={() =>
                                                    setDeleteTarget(movie)
                                                }
                                                className="text-[var(--status-danger-text)] hover:bg-[var(--status-danger-bg)] hover:text-[var(--status-danger-text)]"
                                            >
                                                Hapus
                                            </Button>
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                    </div>

                    {/* Pagination */}
                    {movies.last_page > 1 && (
                        <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                            <p className="text-xs text-[var(--text-muted)] tabular-nums">
                                Menampilkan halaman {movies.current_page} dari{' '}
                                {movies.last_page} ({movies.total} film)
                            </p>
                            <div className="flex flex-wrap items-center gap-1.5">
                                {movies.links.map((link, idx) =>
                                    link.url ? (
                                        <Link
                                            key={`${link.label}-${idx}`}
                                            href={link.url}
                                            preserveScroll
                                            className={cn(
                                                'inline-flex h-8 min-w-8 items-center justify-center rounded-[10px] px-2.5 text-xs font-medium tabular-nums focus-ring transition-colors',
                                                link.active
                                                    ? 'bg-[var(--accent-secondary)] font-semibold text-[var(--text-on-accent)] shadow-[0_4px_12px_var(--accent-secondary-glow)]'
                                                    : 'border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:border-[var(--border-control)] hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)]',
                                            )}
                                        >
                                            <span
                                                dangerouslySetInnerHTML={{
                                                    __html: link.label,
                                                }}
                                            />
                                        </Link>
                                    ) : (
                                        <span
                                            key={`${link.label}-${idx}`}
                                            className="inline-flex h-8 min-w-8 items-center justify-center rounded-[10px] px-2.5 text-xs text-[var(--text-faint)] opacity-55"
                                            dangerouslySetInnerHTML={{
                                                __html: link.label,
                                            }}
                                        />
                                    ),
                                )}
                            </div>
                        </div>
                    )}
                </div>
            )}

            <MovieFormModal
                open={wizardModal.open}
                movie={wizardModal.movie}
                statusOptions={statusOptions}
                onClose={closeWizardModal}
                onSaved={closeWizardModal}
            />

            <TrailerModal
                open={trailerTarget !== null}
                onClose={() => setTrailerTarget(null)}
                title={trailerTarget?.title ?? ''}
                youtubeId={trailerTarget?.trailer_youtube_id ?? null}
            />

            <Modal
                open={deleteTarget !== null}
                onClose={() => !deleting && setDeleteTarget(null)}
                title="Hapus Film"
                description={`Film "${deleteTarget?.title ?? ''}" akan dihapus permanen beserta daftar pemeran dan berkas medianya.`}
                size="sm"
                footer={
                    <>
                        <Button
                            type="button"
                            variant="secondary"
                            size="sm"
                            disabled={deleting}
                            onClick={() => setDeleteTarget(null)}
                        >
                            Batal
                        </Button>
                        <Button
                            type="button"
                            variant="primary"
                            size="sm"
                            isLoading={deleting}
                            onClick={handleConfirmDelete}
                        >
                            Ya, Hapus Film
                        </Button>
                    </>
                }
            >
                <p className="text-xs leading-5 text-[var(--text-secondary)]">
                    Tindakan ini tidak dapat dibatalkan. Pastikan film ini
                    memang tidak lagi diperlukan di katalog.
                </p>
            </Modal>
        </AdminShell>
    );
}
