import { Deferred, Head, Link, router, usePage } from '@inertiajs/react';
import { useState } from 'react';
import { index as locationsIndex } from '@/actions/App/Http/Controllers/Customer/LocationController';
import {
    index as moviesIndex,
    search as moviesSearch,
} from '@/actions/App/Http/Controllers/Customer/MovieCatalogController';
import {
    AdminPreviewBanner,
    AppShell,
    DurationBadge,
    TrailerModal,
} from '@/components/cinema';
import {
    Badge,
    Button,
    Card,
    CardContent,
    Modal,
    Skeleton,
    Tabs,
} from '@/components/ui';
import { cn } from '@/lib/utils';
import { home } from '@/routes';
import type { MovieStatus, SharedProps } from '@/types';

interface CatalogCast {
    id: number;
    actor_name: string;
    role_name: string | null;
    avatar_url: string | null;
}

interface CatalogCinema {
    id: number;
    name: string;
    city: string;
}

interface CatalogMovie {
    id: number;
    title: string;
    slug: string;
    release_year: number | null;
    release_date: string | null;
    duration_minutes: number | null;
    synopsis: string | null;
    poster_url: string | null;
    trailer_youtube_id: string | null;
    genres: string[];
    status: MovieStatus;
    status_label: string;
    casts: CatalogCast[];
    cinemas: CatalogCinema[];
}

interface MoviesPageProps {
    movies?: CatalogMovie[];
    filters: {
        status: string;
        genre: string;
    };
    genres: string[];
    stats: {
        total: number;
        now_playing: number;
        coming_soon: number;
    };
}

function MoviesGridSkeleton() {
    return (
        <div
            aria-label="Memuat daftar film"
            className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3"
        >
            {Array.from({ length: 6 }).map((_, index) => (
                <Card key={index} className="overflow-hidden">
                    <Skeleton
                        rounded="sm"
                        className="aspect-[3/4] w-full rounded-none"
                    />
                    <CardContent className="space-y-2.5 pt-3.5">
                        <Skeleton className="h-5 w-3/4" />
                        <Skeleton className="h-3 w-1/2" />
                        <Skeleton className="h-7 w-full" />
                        <Skeleton className="h-9 w-full" />
                    </CardContent>
                </Card>
            ))}
        </div>
    );
}

function MoviePosterFallback({
    title,
    releaseYear,
}: {
    title: string;
    releaseYear: number | null;
}) {
    return (
        <div className="flex h-full w-full flex-col items-center justify-center bg-[var(--bg-elevated)] px-5 text-center">
            <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-[14px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-muted)] shadow-[var(--shadow-card)]">
                <svg
                    width="22"
                    height="22"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.6"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    aria-hidden="true"
                >
                    <circle cx="12" cy="12" r="8.5" />
                    <circle cx="12" cy="7.5" r="1.2" />
                    <circle cx="16.5" cy="12" r="1.2" />
                    <circle cx="12" cy="16.5" r="1.2" />
                    <circle cx="7.5" cy="12" r="1.2" />
                </svg>
            </div>
            <p className="line-clamp-2 font-display text-sm font-bold text-[var(--text-primary)]">
                {title}
            </p>
            {releaseYear !== null && (
                <p className="mt-1 font-mono text-[11px] text-[var(--text-muted)] tabular-nums">
                    {releaseYear}
                </p>
            )}
        </div>
    );
}

function MoviesGrid({
    movies,
    isAdminPreview = false,
    onPlayTrailer,
    onPreviewMovie,
    onResetFilters,
    hasActiveFilter,
}: {
    movies: CatalogMovie[];
    isAdminPreview?: boolean;
    onPlayTrailer: (movie: CatalogMovie) => void;
    onPreviewMovie: (movie: CatalogMovie) => void;
    onResetFilters: () => void;
    hasActiveFilter: boolean;
}) {
    if (movies.length === 0) {
        return (
            <Card>
                <CardContent className="flex flex-col items-center justify-center py-14 text-center">
                    <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-[14px] bg-[var(--bg-subtle)] text-[var(--text-muted)]">
                        <svg
                            width="22"
                            height="22"
                            viewBox="0 0 24 24"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="1.6"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            aria-hidden="true"
                        >
                            <circle cx="12" cy="12" r="8.5" />
                            <path d="M8.5 12h7" />
                        </svg>
                    </div>
                    <h2 className="font-display text-sm font-bold text-[var(--text-primary)]">
                        Belum ada film pada kategori ini
                    </h2>
                    <p className="mt-1 max-w-sm text-xs leading-relaxed text-[var(--text-muted)]">
                        Film yang tersedia di database lokal akan tampil di sini
                        setelah dipublikasikan oleh Admin.
                    </p>
                    {hasActiveFilter && (
                        <Button
                            type="button"
                            variant="secondary"
                            size="sm"
                            onClick={onResetFilters}
                            className="mt-4"
                        >
                            Tampilkan Semua Film
                        </Button>
                    )}
                </CardContent>
            </Card>
        );
    }

    return (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {movies.map((movie) => {
                const isNowPlaying = movie.status === 'now_playing';
                const hasTrailer =
                    typeof movie.trailer_youtube_id === 'string' &&
                    movie.trailer_youtube_id.trim() !== '';

                return (
                    <article
                        key={movie.id}
                        className="group flex flex-col overflow-hidden rounded-[20px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] shadow-[var(--shadow-card)] transition-all duration-150 ease-out hover:-translate-y-0.5 hover:border-[var(--border-control)] hover:shadow-[var(--shadow-elevated)]"
                    >
                        <div className="relative aspect-[3/4] w-full overflow-hidden bg-[var(--bg-subtle)]">
                            <button
                                type="button"
                                onClick={() => onPreviewMovie(movie)}
                                aria-label={`Lihat detail ${movie.title}`}
                                className="block h-full w-full cursor-pointer text-left focus-ring"
                            >
                                {movie.poster_url ? (
                                    <img
                                        src={movie.poster_url}
                                        alt={`Poster film ${movie.title}`}
                                        className="h-full w-full object-cover object-top transition-transform duration-200 ease-out group-hover:scale-[1.02]"
                                    />
                                ) : (
                                    <MoviePosterFallback
                                        title={movie.title}
                                        releaseYear={movie.release_year}
                                    />
                                )}
                            </button>

                            <div
                                aria-hidden="true"
                                className="pointer-events-none absolute inset-x-0 bottom-0 h-24 bg-[linear-gradient(to_bottom,transparent_0%,var(--bg-surface)_98%)]"
                            />

                            <div className="absolute top-3 left-3 z-10">
                                <Badge
                                    variant={isNowPlaying ? 'blue' : 'warning'}
                                    className="shadow-[var(--shadow-card)]"
                                >
                                    {movie.status_label}
                                </Badge>
                            </div>

                            <div className="absolute right-3 bottom-3 left-3 z-10 flex items-center justify-between gap-2">
                                {typeof movie.duration_minutes === 'number' &&
                                movie.duration_minutes > 0 ? (
                                    <DurationBadge
                                        minutes={movie.duration_minutes}
                                    />
                                ) : (
                                    <span />
                                )}

                                {hasTrailer && (
                                    <button
                                        type="button"
                                        onClick={() => onPlayTrailer(movie)}
                                        aria-label={`Putar trailer ${movie.title}`}
                                        title="Putar Trailer"
                                        className="inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-[10px] bg-[var(--accent-primary)] text-[var(--text-on-accent)] shadow-[var(--shadow-primary-glow)] focus-ring transition-all duration-150 ease-out hover:-translate-y-px hover:bg-[var(--accent-primary-hover)] active:translate-y-0"
                                    >
                                        <svg
                                            width="12"
                                            height="12"
                                            viewBox="0 0 16 16"
                                            fill="currentColor"
                                            aria-hidden="true"
                                            className="ml-0.5"
                                        >
                                            <path d="M4.5 3.2a.8.8 0 0 1 1.2-.69l7.6 4.8a.8.8 0 0 1 0 1.38l-7.6 4.8a.8.8 0 0 1-1.2-.69V3.2Z" />
                                        </svg>
                                    </button>
                                )}
                            </div>
                        </div>

                        <div className="flex flex-1 flex-col px-4 pt-2 pb-4">
                            <button
                                type="button"
                                onClick={() => onPreviewMovie(movie)}
                                className="cursor-pointer rounded-[6px] text-left focus-ring"
                            >
                                <h2 className="line-clamp-1 font-display text-[15px] leading-snug font-bold text-[var(--text-primary)] transition-colors group-hover:text-[var(--accent-primary-ink)]">
                                    {movie.title}
                                </h2>
                            </button>

                            <p className="mt-0.5 line-clamp-1 text-xs text-[var(--text-muted)]">
                                {movie.genres.length > 0
                                    ? movie.genres.join(', ')
                                    : 'Genre belum ditentukan'}
                            </p>

                            {movie.synopsis ? (
                                <p className="mt-2 line-clamp-2 text-xs leading-relaxed text-[var(--text-secondary)]">
                                    {movie.synopsis}
                                </p>
                            ) : (
                                <p className="mt-2 text-xs text-[var(--text-muted)]">
                                    Sinopsis belum tersedia.
                                </p>
                            )}

                            <div className="mt-auto flex items-center gap-2 pt-3.5">
                                {isNowPlaying ? (
                                    <Link
                                        href={home.url({
                                            query: { movie: movie.id },
                                        })}
                                        className={cn(
                                            'inline-flex h-9 flex-1 items-center justify-center rounded-[10px] px-3.5 text-xs font-semibold focus-ring transition-all duration-150 ease-out',
                                            isAdminPreview
                                                ? 'border border-[var(--status-info-border)] bg-[var(--accent-secondary-soft)] text-[var(--accent-secondary-ink)] hover:bg-[var(--bg-elevated)]'
                                                : 'bg-[var(--accent-primary)] text-[var(--text-on-accent)] shadow-[var(--shadow-primary-glow)] hover:-translate-y-px hover:bg-[var(--accent-primary-hover)] active:translate-y-0',
                                        )}
                                    >
                                        {isAdminPreview
                                            ? 'Pratinjau Jadwal'
                                            : 'Pesan Tiket'}
                                    </Link>
                                ) : (
                                    <span className="inline-flex h-9 flex-1 items-center justify-center rounded-[10px] border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-3.5 text-xs font-medium text-[var(--text-muted)]">
                                        {movie.release_date
                                            ? `Rilis ${movie.release_date}`
                                            : 'Segera Tayang'}
                                    </span>
                                )}

                                <button
                                    type="button"
                                    onClick={() => onPreviewMovie(movie)}
                                    className="inline-flex h-9 cursor-pointer items-center justify-center rounded-[10px] border border-[var(--border-control)] bg-[var(--bg-elevated)] px-3 text-xs font-medium text-[var(--text-primary)] focus-ring transition-colors hover:border-[var(--border-control-hover)] hover:bg-[var(--bg-subtle)]"
                                >
                                    Detail
                                </button>
                            </div>
                        </div>
                    </article>
                );
            })}
        </div>
    );
}

export default function Movies({
    movies,
    filters,
    genres,
    stats,
}: MoviesPageProps) {
    const { props } = usePage<SharedProps>();
    const activeCinema = props.activeCinema ?? null;
    const isAdminPreview = props.auth?.user?.role === 'admin';

    const [status, setStatus] = useState(filters.status);
    const [genre, setGenre] = useState(filters.genre);
    const [trailerMovie, setTrailerMovie] = useState<CatalogMovie | null>(null);
    const [previewMovie, setPreviewMovie] = useState<CatalogMovie | null>(null);

    const applyFilters = (next: { status?: string; genre?: string }) => {
        const nextStatus = next.status ?? status;
        const nextGenre = next.genre ?? genre;

        setStatus(nextStatus);
        setGenre(nextGenre);

        const query: Record<string, string> = {};
        if (nextStatus !== '') {
            query.status = nextStatus;
        }
        if (nextGenre !== '') {
            query.genre = nextGenre;
        }

        router.get(
            moviesIndex.url({ query }),
            {},
            { preserveState: true, replace: true },
        );
    };

    const handleResetFilters = () => {
        applyFilters({ status: '', genre: '' });
    };

    const statusTabs = [
        { value: '', label: 'Semua', count: stats.total },
        {
            value: 'now_playing',
            label: 'Now Playing',
            count: stats.now_playing,
            badgeVariant: 'blue' as const,
        },
        {
            value: 'coming_soon',
            label: 'Coming Soon',
            count: stats.coming_soon,
        },
    ];

    return (
        <AppShell activeNav="movies" size="wide" viewportFit>
            <Head title="Katalog Film" />

            <div className="flex flex-1 flex-col">
                <header className="flex flex-wrap items-center justify-between gap-4 border-b border-[var(--border-subtle)] bg-[var(--bg-surface)] px-4 py-4 sm:px-8">
                    <div>
                        <p className="text-[11px] font-medium text-[var(--text-muted)]">
                            Katalog film lokal
                        </p>
                        <h1 className="font-display text-xl leading-7 tracking-[-0.02em] text-[var(--text-primary)]">
                            <span className="font-bold">Katalog</span>{' '}
                            <span className="font-normal text-[var(--text-secondary)]">
                                Film
                            </span>
                        </h1>
                    </div>

                    <div className="flex flex-wrap items-center gap-2.5">
                        {activeCinema && (
                            <Link
                                href={locationsIndex.url()}
                                className="inline-flex h-9 items-center gap-2 rounded-[12px] border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-3.5 text-xs font-medium text-[var(--text-primary)] focus-ring transition-colors hover:border-[var(--border-control)] hover:bg-[var(--bg-elevated)]"
                            >
                                <span
                                    aria-hidden="true"
                                    className="h-2 w-2 rounded-full bg-[var(--accent-secondary-ink)]"
                                />
                                <span>{activeCinema.name}</span>
                                <span className="text-[var(--text-muted)]">
                                    · {activeCinema.city}
                                </span>
                            </Link>
                        )}

                        <Link
                            href={moviesSearch.url()}
                            className="inline-flex h-9 items-center gap-1.5 rounded-[12px] border border-[var(--border-control)] bg-[var(--bg-elevated)] px-3.5 text-xs font-medium text-[var(--text-primary)] shadow-[var(--shadow-card)] focus-ring transition-colors hover:border-[var(--border-control-hover)] hover:bg-[var(--bg-subtle)]"
                        >
                            <svg
                                width="14"
                                height="14"
                                viewBox="0 0 24 24"
                                fill="none"
                                stroke="currentColor"
                                strokeWidth="1.75"
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                aria-hidden="true"
                            >
                                <circle cx="11" cy="11" r="6.5" />
                                <path d="m20 20-4.2-4.2" />
                            </svg>
                            <span>Cari Film</span>
                        </Link>
                    </div>
                </header>

                <div className="flex-1 space-y-5 bg-[var(--bg-seatmap)] px-4 py-5 sm:px-8">
                    <AdminPreviewBanner />

                    <div className="flex flex-wrap items-center justify-between gap-3">
                        <Tabs
                            items={statusTabs}
                            value={status}
                            onChange={(nextStatus) =>
                                applyFilters({ status: nextStatus })
                            }
                            variant="pills"
                            size="sm"
                            ariaLabel="Filter status film"
                        />

                        {genres.length > 0 && (
                            <div className="flex flex-wrap items-center gap-1.5">
                                <button
                                    type="button"
                                    onClick={() => applyFilters({ genre: '' })}
                                    className={cn(
                                        'h-8 cursor-pointer rounded-[10px] px-3 text-xs font-medium focus-ring transition-colors',
                                        genre === ''
                                            ? 'bg-[var(--text-primary)] font-semibold text-[var(--bg-surface)] shadow-[var(--shadow-card)]'
                                            : 'border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:border-[var(--border-control)] hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)]',
                                    )}
                                >
                                    Semua Genre
                                </button>
                                {genres.map((item) => {
                                    const active = genre === item;

                                    return (
                                        <button
                                            key={item}
                                            type="button"
                                            onClick={() =>
                                                applyFilters({
                                                    genre: active ? '' : item,
                                                })
                                            }
                                            className={cn(
                                                'h-8 cursor-pointer rounded-[10px] px-3 text-xs font-medium focus-ring transition-colors',
                                                active
                                                    ? 'bg-[var(--accent-secondary)] font-semibold text-[var(--text-on-accent)] shadow-[0_4px_12px_var(--accent-secondary-glow)]'
                                                    : 'border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:border-[var(--border-control)] hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)]',
                                            )}
                                        >
                                            {item}
                                        </button>
                                    );
                                })}
                            </div>
                        )}
                    </div>

                    <Deferred data="movies" fallback={<MoviesGridSkeleton />}>
                        <MoviesGrid
                            movies={movies ?? []}
                            isAdminPreview={isAdminPreview}
                            onPlayTrailer={setTrailerMovie}
                            onPreviewMovie={setPreviewMovie}
                            onResetFilters={handleResetFilters}
                            hasActiveFilter={status !== '' || genre !== ''}
                        />
                    </Deferred>
                </div>
            </div>

            <Modal
                open={previewMovie !== null}
                onClose={() => setPreviewMovie(null)}
                title={previewMovie?.title ?? ''}
                description={
                    previewMovie?.genres.length
                        ? previewMovie.genres.join(', ')
                        : 'Detail Film'
                }
                size="lg"
                footer={
                    previewMovie && (
                        <>
                            {previewMovie.trailer_youtube_id && (
                                <Button
                                    type="button"
                                    variant="secondary"
                                    onClick={() => {
                                        const target = previewMovie;
                                        setPreviewMovie(null);
                                        setTrailerMovie(target);
                                    }}
                                >
                                    Putar Trailer
                                </Button>
                            )}
                            {previewMovie.status === 'now_playing' ? (
                                <Link
                                    href={home.url({
                                        query: { movie: previewMovie.id },
                                    })}
                                    className={cn(
                                        'inline-flex h-10 items-center justify-center rounded-[12px] px-5 text-xs font-semibold focus-ring transition-all',
                                        isAdminPreview
                                            ? 'border border-[var(--status-info-border)] bg-[var(--accent-secondary-soft)] text-[var(--accent-secondary-ink)] hover:bg-[var(--bg-elevated)]'
                                            : 'bg-[var(--accent-primary)] text-[var(--text-on-accent)] shadow-[var(--shadow-primary-glow)] hover:bg-[var(--accent-primary-hover)]',
                                    )}
                                >
                                    {isAdminPreview
                                        ? 'Pratinjau Jadwal'
                                        : 'Pesan Tiket'}
                                </Link>
                            ) : (
                                <Button
                                    type="button"
                                    variant="ghost"
                                    onClick={() => setPreviewMovie(null)}
                                >
                                    Tutup
                                </Button>
                            )}
                        </>
                    )
                }
            >
                {previewMovie && (
                    <div className="grid grid-cols-1 gap-5 sm:grid-cols-[170px_1fr]">
                        <div className="relative aspect-[2/3] w-full overflow-hidden rounded-[14px] border border-[var(--border-subtle)] bg-[var(--bg-elevated)]">
                            {previewMovie.poster_url ? (
                                <img
                                    src={previewMovie.poster_url}
                                    alt={`Poster ${previewMovie.title}`}
                                    className="h-full w-full object-cover object-top"
                                />
                            ) : (
                                <MoviePosterFallback
                                    title={previewMovie.title}
                                    releaseYear={previewMovie.release_year}
                                />
                            )}
                        </div>

                        <div className="space-y-4">
                            <div className="flex flex-wrap items-center gap-2">
                                <Badge
                                    variant={
                                        previewMovie.status === 'now_playing'
                                            ? 'blue'
                                            : 'warning'
                                    }
                                >
                                    {previewMovie.status_label}
                                </Badge>
                                {previewMovie.duration_minutes && (
                                    <Badge
                                        variant="neutral"
                                        className="font-mono tabular-nums"
                                    >
                                        {previewMovie.duration_minutes} min
                                    </Badge>
                                )}
                                {previewMovie.release_year && (
                                    <Badge
                                        variant="muted"
                                        className="font-mono tabular-nums"
                                    >
                                        {previewMovie.release_year}
                                    </Badge>
                                )}
                            </div>

                            <p className="text-[13px] leading-relaxed text-[var(--text-secondary)]">
                                {previewMovie.synopsis ??
                                    'Sinopsis lengkap belum tersedia untuk film ini.'}
                            </p>

                            {previewMovie.casts.length > 0 && (
                                <div className="space-y-1.5">
                                    <p className="font-display text-xs font-semibold text-[var(--text-primary)]">
                                        Pemeran
                                    </p>
                                    <div className="flex flex-wrap gap-1.5">
                                        {previewMovie.casts.map((cast) => (
                                            <Badge
                                                key={cast.id}
                                                variant="neutral"
                                            >
                                                {cast.actor_name}
                                            </Badge>
                                        ))}
                                    </div>
                                </div>
                            )}

                            {previewMovie.cinemas.length > 0 && (
                                <div className="space-y-1.5">
                                    <p className="font-display text-xs font-semibold text-[var(--text-primary)]">
                                        Tayang di Bioskop
                                    </p>
                                    <div className="flex flex-wrap gap-1.5">
                                        {previewMovie.cinemas.map((cinema) => (
                                            <Badge
                                                key={cinema.id}
                                                variant="muted"
                                            >
                                                {cinema.name} · {cinema.city}
                                            </Badge>
                                        ))}
                                    </div>
                                </div>
                            )}
                        </div>
                    </div>
                )}
            </Modal>

            <TrailerModal
                open={trailerMovie !== null}
                onClose={() => setTrailerMovie(null)}
                title={trailerMovie?.title ?? ''}
                youtubeId={trailerMovie?.trailer_youtube_id ?? null}
            />
        </AppShell>
    );
}
