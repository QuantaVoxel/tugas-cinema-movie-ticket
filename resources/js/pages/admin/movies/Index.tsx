import { Head, Link, router } from '@inertiajs/react';
import { useState, type FormEvent } from 'react';
import {
    create,
    destroy,
    edit,
    index,
} from '@/actions/App/Http/Controllers/Admin/MovieController';
import { AdminShell } from '@/components/admin/AdminShell';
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
import type { Movie, MovieSource, MovieStatus, PaginatedData } from '@/types';

interface AdminMovieRow extends Movie {
    casts_count: number;
    showtimes_count: number;
}

interface SelectOption {
    value: string;
    label: string;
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
    now_playing: { label: 'Now Playing', variant: 'blue' },
    coming_soon: { label: 'Coming Soon', variant: 'warning' },
    draft: { label: 'Draft', variant: 'neutral' },
    archived: { label: 'Archived', variant: 'muted' },
};

const SOURCE_BADGE_MAP: Record<
    MovieSource,
    { label: string; variant: BadgeVariant }
> = {
    kinocheck: { label: 'KinoCheck', variant: 'blue' },
    manual: { label: 'Manual', variant: 'muted' },
};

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
    const [trailerTarget, setTrailerTarget] = useState<AdminMovieRow | null>(
        null,
    );
    const [deleteTarget, setDeleteTarget] = useState<AdminMovieRow | null>(
        null,
    );
    const [deleting, setDeleting] = useState(false);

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

    return (
        <AdminShell
            title="Manajemen Film"
            subtitle="Kelola katalog film lokal, tarik metadata KinoCheck API, atau input manual."
            activeNav="movies"
            actions={
                <Link
                    href={create.url()}
                    className="inline-flex h-11 items-center justify-center gap-2 rounded-[12px] bg-[#E8402F] px-5 text-sm font-semibold text-white shadow-[0_8px_20px_rgba(232,64,47,0.35)] transition-all duration-150 ease-out hover:-translate-y-px hover:bg-[#DC3626] hover:shadow-[0_10px_24px_rgba(232,64,47,0.42)]"
                >
                    <svg
                        width="16"
                        height="16"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        aria-hidden="true"
                    >
                        <path d="M12 5v14M5 12h14" />
                    </svg>
                    Tambah Film
                </Link>
            }
        >
            <Head title="Manajemen Film — Admin" />

            {/* Ringkasan Statistik */}
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                <Card>
                    <CardContent className="p-4">
                        <p className="text-[11px] font-medium text-[#8A8F98]">
                            Total Film
                        </p>
                        <p className="mt-1 text-2xl font-bold text-[#23262D]">
                            {stats.total}
                        </p>
                    </CardContent>
                </Card>
                <Card>
                    <CardContent className="p-4">
                        <p className="text-[11px] font-medium text-[#8A8F98]">
                            Now Playing
                        </p>
                        <p className="mt-1 text-2xl font-bold text-[#1D7FA8]">
                            {stats.now_playing}
                        </p>
                    </CardContent>
                </Card>
                <Card>
                    <CardContent className="p-4">
                        <p className="text-[11px] font-medium text-[#8A8F98]">
                            Coming Soon
                        </p>
                        <p className="mt-1 text-2xl font-bold text-[#23262D]">
                            {stats.coming_soon}
                        </p>
                    </CardContent>
                </Card>
                <Card>
                    <CardContent className="p-4">
                        <p className="text-[11px] font-medium text-[#8A8F98]">
                            Draft
                        </p>
                        <p className="mt-1 text-2xl font-bold text-[#6B7078]">
                            {stats.draft}
                        </p>
                    </CardContent>
                </Card>
            </div>

            {/* Filter Bar */}
            <Card>
                <CardContent className="p-4 sm:p-5">
                    <form
                        onSubmit={handleSearchSubmit}
                        className="grid grid-cols-1 gap-3 md:grid-cols-12 md:items-end"
                    >
                        <div className="md:col-span-5">
                            <Input
                                label="Cari Film"
                                value={search}
                                onChange={(e) => setSearch(e.target.value)}
                                placeholder="Judul film, TMDB ID, IMDb ID, atau KinoCheck ID..."
                            />
                        </div>
                        <div className="md:col-span-3">
                            <Select
                                label="Status"
                                value={status}
                                onChange={(e) => {
                                    const nextStatus = e.target.value;
                                    setStatus(nextStatus);
                                    applyFilters({ status: nextStatus });
                                }}
                            >
                                <option value="">Semua Status</option>
                                {statusOptions.map((opt) => (
                                    <option key={opt.value} value={opt.value}>
                                        {opt.label}
                                    </option>
                                ))}
                            </Select>
                        </div>
                        <div className="md:col-span-2">
                            <Select
                                label="Sumber"
                                value={source}
                                onChange={(e) => {
                                    const nextSource = e.target.value;
                                    setSource(nextSource);
                                    applyFilters({ source: nextSource });
                                }}
                            >
                                <option value="">Semua Sumber</option>
                                {sourceOptions.map((opt) => (
                                    <option key={opt.value} value={opt.value}>
                                        {opt.label}
                                    </option>
                                ))}
                            </Select>
                        </div>
                        <div className="flex items-center gap-2 md:col-span-2">
                            <Button
                                type="submit"
                                variant="secondary"
                                className="flex-1"
                            >
                                Cari
                            </Button>
                            {(filters.search ||
                                filters.status ||
                                filters.source) && (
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
                </CardContent>
            </Card>

            {/* Daftar Film */}
            {movies.data.length === 0 ? (
                <Card>
                    <CardContent className="flex flex-col items-center justify-center px-6 py-14 text-center">
                        <div className="flex h-12 w-12 items-center justify-center rounded-[14px] bg-[#F3F4F6] text-[#8A8F98]">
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
                        <h2 className="mt-4 text-base font-bold text-[#23262D]">
                            Belum ada film ditemukan
                        </h2>
                        <p className="mt-1 max-w-md text-xs leading-5 text-[#8A8F98]">
                            Tambahkan film baru lewat pencarian KinoCheck API
                            atau gunakan mode Input Manual Tanpa KinoCheck.
                        </p>
                        <Link
                            href={create.url()}
                            className="mt-5 inline-flex h-10 items-center justify-center rounded-[12px] bg-[#E8402F] px-4 text-xs font-semibold text-white shadow-[0_8px_20px_rgba(232,64,47,0.35)]"
                        >
                            Tambah Film Pertama
                        </Link>
                    </CardContent>
                </Card>
            ) : (
                <div className="space-y-3">
                    {movies.data.map((movie) => {
                        const statusMeta = STATUS_BADGE_MAP[movie.status];
                        const sourceMeta = SOURCE_BADGE_MAP[movie.source];
                        const isReadyForPublish =
                            Boolean(movie.synopsis?.trim()) &&
                            (movie.duration_minutes ?? 0) > 0 &&
                            Boolean(movie.poster_path);

                        return (
                            <Card key={movie.id} className="overflow-hidden">
                                <CardContent className="flex flex-col gap-4 p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5">
                                    <div className="flex min-w-0 items-start gap-4">
                                        <div className="relative h-24 w-16 shrink-0 overflow-hidden rounded-[12px] bg-[#F3F4F6]">
                                            {movie.poster_url ? (
                                                <img
                                                    src={movie.poster_url}
                                                    alt={`Poster ${movie.title}`}
                                                    className="h-full w-full object-cover"
                                                />
                                            ) : (
                                                <div className="flex h-full w-full flex-col items-center justify-center px-1 text-center text-[10px] text-[#8A8F98]">
                                                    <span>Tanpa</span>
                                                    <span>Poster</span>
                                                </div>
                                            )}
                                        </div>

                                        <div className="min-w-0 space-y-1.5">
                                            <div className="flex flex-wrap items-center gap-2">
                                                <h2 className="truncate text-[15px] font-bold text-[#23262D]">
                                                    {movie.title}
                                                </h2>
                                                {movie.release_year && (
                                                    <span className="text-xs font-medium text-[#8A8F98]">
                                                        ({movie.release_year})
                                                    </span>
                                                )}
                                                <Badge
                                                    variant={statusMeta.variant}
                                                >
                                                    {statusMeta.label}
                                                </Badge>
                                                <Badge
                                                    variant={sourceMeta.variant}
                                                >
                                                    {sourceMeta.label}
                                                </Badge>
                                            </div>

                                            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[#6B7078]">
                                                <span>
                                                    {movie.duration_minutes
                                                        ? `${movie.duration_minutes} min`
                                                        : 'Durasi belum diisi'}
                                                </span>
                                                <span aria-hidden="true">
                                                    ·
                                                </span>
                                                <span>
                                                    {movie.casts_count} pemeran
                                                </span>
                                                <span aria-hidden="true">
                                                    ·
                                                </span>
                                                <span>
                                                    {movie.showtimes_count}{' '}
                                                    jadwal
                                                </span>
                                                {movie.tmdb_id && (
                                                    <>
                                                        <span aria-hidden="true">
                                                            ·
                                                        </span>
                                                        <span className="text-[#8A8F98]">
                                                            TMDB #
                                                            {movie.tmdb_id}
                                                        </span>
                                                    </>
                                                )}
                                            </div>

                                            <div className="flex flex-wrap items-center gap-1.5">
                                                {movie.genres.map((genre) => (
                                                    <span
                                                        key={genre}
                                                        className="rounded-[6px] bg-[#F3F4F6] px-2 py-0.5 text-[11px] font-medium text-[#6B7078]"
                                                    >
                                                        {genre}
                                                    </span>
                                                ))}
                                                {!isReadyForPublish && (
                                                    <Badge variant="warning">
                                                        Data lokal belum lengkap
                                                    </Badge>
                                                )}
                                            </div>
                                        </div>
                                    </div>

                                    <div className="flex flex-wrap items-center gap-2 sm:shrink-0">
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
                                        <Link
                                            href={edit.url(movie.id)}
                                            className="inline-flex h-9 items-center justify-center rounded-[10px] bg-[#F3F4F6] px-3.5 text-xs font-medium text-[#23262D] transition-colors hover:bg-[#E8E9EC]"
                                        >
                                            Edit
                                        </Link>
                                        <Button
                                            type="button"
                                            variant="ghost"
                                            size="sm"
                                            disabled={movie.showtimes_count > 0}
                                            title={
                                                movie.showtimes_count > 0
                                                    ? 'Film yang memiliki jadwal tayang tidak dapat dihapus'
                                                    : 'Hapus film'
                                            }
                                            onClick={() =>
                                                setDeleteTarget(movie)
                                            }
                                            className="text-[#B83225] hover:bg-[#FFF5F4] hover:text-[#B83225]"
                                        >
                                            Hapus
                                        </Button>
                                    </div>
                                </CardContent>
                            </Card>
                        );
                    })}

                    {/* Pagination */}
                    {movies.last_page > 1 && (
                        <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
                            <p className="text-xs text-[#8A8F98]">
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
                                            className={`inline-flex h-9 min-w-9 items-center justify-center rounded-[10px] px-3 text-xs font-medium transition-colors ${
                                                link.active
                                                    ? 'bg-[#6DBFE6] font-semibold text-white'
                                                    : 'border border-[#E6E8EB] bg-white text-[#6B7078] hover:bg-[#F3F4F6]'
                                            }`}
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
                                            className="inline-flex h-9 min-w-9 items-center justify-center rounded-[10px] px-3 text-xs text-[#C9CCD2]"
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
                <p className="text-xs leading-5 text-[#6B7078]">
                    Tindakan ini tidak dapat dibatalkan. Pastikan film ini
                    memang tidak lagi diperlukan di katalog.
                </p>
            </Modal>
        </AdminShell>
    );
}
