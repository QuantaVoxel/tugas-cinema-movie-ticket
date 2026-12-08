import { Head, Link, router, usePage } from '@inertiajs/react';
import { useEffect, useRef, useState, type FormEvent } from 'react';
import { index as locationsIndex } from '@/actions/App/Http/Controllers/Customer/LocationController';
import { search as moviesSearch } from '@/actions/App/Http/Controllers/Customer/MovieCatalogController';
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
    Input,
    Modal,
    Select,
    Skeleton,
} from '@/components/ui';
import { cn } from '@/lib/utils';
import { home } from '@/routes';
import type { CinemaSummary, MovieStatus, SharedProps } from '@/types';

interface SearchCast {
    id: number;
    actor_name: string;
    role_name: string | null;
    avatar_url: string | null;
}

interface SearchMovie {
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
    casts: SearchCast[];
    cinemas: CinemaSummary[];
}

interface SearchPageProps {
    movies: SearchMovie[];
    filters: {
        q: string;
        genre: string;
        cinema: number | null;
    };
    genres: string[];
    cinemas: CinemaSummary[];
}

function SearchResultsSkeleton() {
    return (
        <div
            aria-label="Mencari film lokal"
            className="grid grid-cols-1 gap-4 md:grid-cols-2"
        >
            {Array.from({ length: 4 }).map((_, index) => (
                <Card key={index}>
                    <CardContent className="flex gap-4 pt-5">
                        <Skeleton className="h-36 w-24 shrink-0" />
                        <div className="flex-1 space-y-2.5">
                            <Skeleton className="h-5 w-3/4" />
                            <Skeleton className="h-3 w-1/2" />
                            <Skeleton className="h-8 w-full" />
                            <Skeleton className="h-9 w-32" />
                        </div>
                    </CardContent>
                </Card>
            ))}
        </div>
    );
}

export default function Search({
    movies,
    filters,
    genres,
    cinemas,
}: SearchPageProps) {
    const { props } = usePage<SharedProps>();
    const activeCinema = props.activeCinema ?? null;
    const isAdminPreview = props.auth?.user?.role === 'admin';

    const [queryTerm, setQueryTerm] = useState(filters.q);
    const [selectedGenre, setSelectedGenre] = useState(filters.genre);
    const [selectedCinema, setSelectedCinema] = useState(
        filters.cinema !== null ? String(filters.cinema) : '',
    );
    const [isSearching, setIsSearching] = useState(false);
    const [trailerMovie, setTrailerMovie] = useState<SearchMovie | null>(null);
    const [previewMovie, setPreviewMovie] = useState<SearchMovie | null>(null);
    const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

    useEffect(() => {
        return () => {
            if (debounceRef.current !== null) {
                clearTimeout(debounceRef.current);
            }
        };
    }, []);

    const executeSearch = (next: {
        q?: string;
        genre?: string;
        cinema?: string;
    }) => {
        const nextQ = (next.q ?? queryTerm).trim();
        const nextGenre = next.genre ?? selectedGenre;
        const nextCinema = next.cinema ?? selectedCinema;

        const query: Record<string, string> = {};
        if (nextQ !== '') {
            query.q = nextQ;
        }
        if (nextGenre !== '') {
            query.genre = nextGenre;
        }
        if (nextCinema !== '') {
            query.cinema = nextCinema;
        }

        router.get(
            moviesSearch.url({ query }),
            {},
            {
                preserveState: true,
                replace: true,
                onStart: () => setIsSearching(true),
                onFinish: () => setIsSearching(false),
            },
        );
    };

    const handleQueryChange = (value: string) => {
        setQueryTerm(value);

        if (debounceRef.current !== null) {
            clearTimeout(debounceRef.current);
        }

        debounceRef.current = setTimeout(() => {
            executeSearch({ q: value });
        }, 300);
    };

    const handleFormSubmit = (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        if (debounceRef.current !== null) {
            clearTimeout(debounceRef.current);
        }
        executeSearch({ q: queryTerm });
    };

    const handleGenreClick = (genre: string) => {
        const nextGenre = selectedGenre === genre ? '' : genre;
        setSelectedGenre(nextGenre);
        executeSearch({ genre: nextGenre });
    };

    const handleCinemaChange = (cinemaValue: string) => {
        setSelectedCinema(cinemaValue);
        executeSearch({ cinema: cinemaValue });
    };

    const handleReset = () => {
        if (debounceRef.current !== null) {
            clearTimeout(debounceRef.current);
        }
        setQueryTerm('');
        setSelectedGenre('');
        setSelectedCinema('');
        executeSearch({ q: '', genre: '', cinema: '' });
    };

    const hasFilters =
        queryTerm.trim() !== '' ||
        selectedGenre !== '' ||
        selectedCinema !== '';

    return (
        <AppShell activeNav="search" size="wide" viewportFit>
            <Head title="Cari Film" />

            <div className="flex flex-1 flex-col">
                <header className="flex flex-wrap items-center justify-between gap-4 border-b border-[var(--border-subtle)] bg-[var(--bg-surface)] px-4 py-4 sm:px-8">
                    <div>
                        <p className="text-[11px] font-medium text-[var(--text-muted)]">
                            Pencarian katalog lokal
                        </p>
                        <h1 className="font-display text-xl leading-7 tracking-[-0.02em] text-[var(--text-primary)]">
                            <span className="font-bold">Cari</span>{' '}
                            <span className="font-normal text-[var(--text-secondary)]">
                                Film &amp; Jadwal
                            </span>
                        </h1>
                    </div>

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
                </header>

                <div className="flex-1 space-y-5 bg-[var(--bg-seatmap)] px-4 py-5 sm:px-8">
                    <AdminPreviewBanner />

                    <Card>
                        <CardContent className="space-y-3 pt-4 pb-4">
                            <form
                                onSubmit={handleFormSubmit}
                                className="grid grid-cols-1 gap-3 md:grid-cols-[1fr_220px_auto]"
                            >
                                <Input
                                    type="search"
                                    value={queryTerm}
                                    onChange={(e) =>
                                        handleQueryChange(e.target.value)
                                    }
                                    placeholder="Cari judul film, genre, pemeran, atau lokasi bioskop..."
                                    aria-label="Kata kunci pencarian film"
                                    leftSlot={
                                        <svg
                                            width="16"
                                            height="16"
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
                                    }
                                    rightSlot={
                                        queryTerm !== '' ? (
                                            <button
                                                type="button"
                                                onClick={() => {
                                                    setQueryTerm('');
                                                    executeSearch({ q: '' });
                                                }}
                                                aria-label="Hapus kata kunci"
                                                className="cursor-pointer rounded-[6px] p-1 text-[var(--text-muted)] focus-ring transition-colors hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)]"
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
                                                    <path d="M18 6 6 18" />
                                                    <path d="m6 6 12 12" />
                                                </svg>
                                            </button>
                                        ) : undefined
                                    }
                                />

                                <Select
                                    value={selectedCinema}
                                    onChange={(e) =>
                                        handleCinemaChange(e.target.value)
                                    }
                                    aria-label="Filter lokasi bioskop"
                                >
                                    <option
                                        value=""
                                        className="bg-[var(--bg-elevated)] text-[var(--text-primary)]"
                                    >
                                        Semua Lokasi Bioskop
                                    </option>
                                    {cinemas.map((cinema) => (
                                        <option
                                            key={cinema.id}
                                            value={String(cinema.id)}
                                            className="bg-[var(--bg-elevated)] text-[var(--text-primary)]"
                                        >
                                            {cinema.name} ({cinema.city})
                                        </option>
                                    ))}
                                </Select>

                                <Button type="submit" variant="primary">
                                    Cari
                                </Button>
                            </form>

                            {genres.length > 0 && (
                                <div className="flex flex-wrap items-center gap-2 pt-1">
                                    <span className="text-[11px] font-medium text-[var(--text-muted)]">
                                        Genre:
                                    </span>
                                    <button
                                        type="button"
                                        onClick={() => handleGenreClick('')}
                                        className={cn(
                                            'h-8 cursor-pointer rounded-[10px] px-3 text-xs font-medium focus-ring transition-colors',
                                            selectedGenre === ''
                                                ? 'bg-[var(--text-primary)] font-semibold text-[var(--bg-surface)] shadow-[var(--shadow-card)]'
                                                : 'border border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[var(--text-secondary)] hover:border-[var(--border-control)] hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)]',
                                        )}
                                    >
                                        Semua
                                    </button>
                                    {genres.map((item) => {
                                        const isActive = selectedGenre === item;

                                        return (
                                            <button
                                                key={item}
                                                type="button"
                                                onClick={() =>
                                                    handleGenreClick(item)
                                                }
                                                className={cn(
                                                    'h-8 cursor-pointer rounded-[10px] px-3 text-xs font-medium focus-ring transition-colors',
                                                    isActive
                                                        ? 'bg-[var(--accent-secondary)] font-semibold text-[var(--text-on-accent)] shadow-[0_4px_12px_var(--accent-secondary-glow)]'
                                                        : 'border border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[var(--text-secondary)] hover:border-[var(--border-control)] hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)]',
                                                )}
                                            >
                                                {item}
                                            </button>
                                        );
                                    })}
                                </div>
                            )}
                        </CardContent>
                    </Card>

                    <div className="flex flex-wrap items-center justify-between gap-2">
                        <p className="text-xs text-[var(--text-secondary)]">
                            Menampilkan{' '}
                            <span className="font-mono font-bold text-[var(--text-primary)] tabular-nums">
                                {movies.length}
                            </span>{' '}
                            film lokal
                            {queryTerm.trim() !== ''
                                ? ` untuk "${queryTerm.trim()}"`
                                : ''}
                        </p>

                        {hasFilters && (
                            <button
                                type="button"
                                onClick={handleReset}
                                className="cursor-pointer rounded-[6px] px-1.5 py-0.5 text-xs font-semibold text-[var(--accent-secondary-ink)] focus-ring hover:underline"
                            >
                                Reset Filter
                            </button>
                        )}
                    </div>

                    {isSearching ? (
                        <SearchResultsSkeleton />
                    ) : movies.length === 0 ? (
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
                                        <circle cx="11" cy="11" r="6.5" />
                                        <path d="m20 20-4.2-4.2" />
                                    </svg>
                                </div>
                                <h2 className="font-display text-sm font-bold text-[var(--text-primary)]">
                                    Film tidak ditemukan
                                </h2>
                                <p className="mt-1 max-w-sm text-xs leading-relaxed text-[var(--text-muted)]">
                                    Coba cari judul lain, nama pemeran, genre,
                                    atau ubah filter lokasi bioskop.
                                </p>
                                {hasFilters && (
                                    <Button
                                        type="button"
                                        variant="secondary"
                                        size="sm"
                                        onClick={handleReset}
                                        className="mt-4"
                                    >
                                        Reset Pencarian
                                    </Button>
                                )}
                            </CardContent>
                        </Card>
                    ) : (
                        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                            {movies.map((movie) => {
                                const isNowPlaying =
                                    movie.status === 'now_playing';
                                const hasTrailer =
                                    typeof movie.trailer_youtube_id ===
                                        'string' &&
                                    movie.trailer_youtube_id.trim() !== '';
                                const bookingQuery: Record<
                                    string,
                                    string | number
                                > = {
                                    movie: movie.id,
                                };
                                if (selectedCinema !== '') {
                                    bookingQuery.cinema =
                                        Number(selectedCinema);
                                }

                                return (
                                    <article
                                        key={movie.id}
                                        className="group flex gap-3.5 rounded-[20px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-3.5 shadow-[var(--shadow-card)] transition-all duration-150 hover:border-[var(--border-control)] hover:shadow-[var(--shadow-elevated)]"
                                    >
                                        <button
                                            type="button"
                                            onClick={() =>
                                                setPreviewMovie(movie)
                                            }
                                            aria-label={`Lihat detail ${movie.title}`}
                                            className="relative aspect-[2/3] w-20 shrink-0 cursor-pointer overflow-hidden rounded-[14px] border border-[var(--border-subtle)] bg-[var(--bg-elevated)] focus-ring sm:w-24"
                                        >
                                            {movie.poster_url ? (
                                                <img
                                                    src={movie.poster_url}
                                                    alt={`Poster film ${movie.title}`}
                                                    className="h-full w-full object-cover object-top transition-transform duration-200 group-hover:scale-[1.02]"
                                                />
                                            ) : (
                                                <div className="flex h-full w-full items-center justify-center p-2 text-center text-[11px] font-bold text-[var(--text-muted)]">
                                                    {movie.title}
                                                </div>
                                            )}

                                            {typeof movie.duration_minutes ===
                                                'number' &&
                                                movie.duration_minutes > 0 && (
                                                    <div className="absolute right-1.5 bottom-1.5 left-1.5 flex justify-center">
                                                        <DurationBadge
                                                            minutes={
                                                                movie.duration_minutes
                                                            }
                                                        />
                                                    </div>
                                                )}
                                        </button>

                                        <div className="flex min-w-0 flex-1 flex-col">
                                            <div className="flex flex-wrap items-center gap-2">
                                                <Badge
                                                    variant={
                                                        isNowPlaying
                                                            ? 'blue'
                                                            : 'warning'
                                                    }
                                                >
                                                    {movie.status_label}
                                                </Badge>
                                                {movie.release_year !==
                                                    null && (
                                                    <span className="font-mono text-[11px] text-[var(--text-muted)] tabular-nums">
                                                        {movie.release_year}
                                                    </span>
                                                )}
                                            </div>

                                            <button
                                                type="button"
                                                onClick={() =>
                                                    setPreviewMovie(movie)
                                                }
                                                className="mt-1.5 cursor-pointer rounded-[6px] text-left focus-ring"
                                            >
                                                <h2 className="truncate font-display text-[15px] font-bold text-[var(--text-primary)] transition-colors group-hover:text-[var(--accent-primary-ink)]">
                                                    {movie.title}
                                                </h2>
                                            </button>

                                            <p className="mt-0.5 truncate text-xs text-[var(--text-muted)]">
                                                {movie.genres.length > 0
                                                    ? movie.genres.join(', ')
                                                    : 'Umum'}
                                            </p>

                                            {movie.casts.length > 0 && (
                                                <div className="mt-2 flex flex-wrap gap-1">
                                                    {movie.casts
                                                        .slice(0, 3)
                                                        .map((cast) => (
                                                            <span
                                                                key={cast.id}
                                                                className="rounded-[8px] border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-2 py-0.5 text-[11px] font-medium text-[var(--text-secondary)]"
                                                            >
                                                                {
                                                                    cast.actor_name
                                                                }
                                                            </span>
                                                        ))}
                                                </div>
                                            )}

                                            {movie.cinemas.length > 0 && (
                                                <p className="mt-2 line-clamp-1 text-xs text-[var(--text-secondary)]">
                                                    <span className="font-semibold text-[var(--text-primary)]">
                                                        Bioskop:
                                                    </span>{' '}
                                                    {movie.cinemas
                                                        .map((c) => c.name)
                                                        .join(', ')}
                                                </p>
                                            )}

                                            <div className="mt-auto flex flex-wrap items-center gap-2 pt-3">
                                                {isNowPlaying ? (
                                                    <Link
                                                        href={home.url({
                                                            query: bookingQuery,
                                                        })}
                                                        className={cn(
                                                            'inline-flex h-9 items-center justify-center rounded-[10px] px-3.5 text-xs font-semibold focus-ring transition-all duration-150 ease-out',
                                                            isAdminPreview
                                                                ? 'border border-[var(--status-info-border)] bg-[var(--accent-secondary-soft)] text-[var(--accent-secondary-ink)] hover:bg-[var(--bg-elevated)]'
                                                                : 'bg-[var(--accent-primary)] text-[var(--text-on-accent)] shadow-[var(--shadow-primary-glow)] hover:-translate-y-px hover:bg-[var(--accent-primary-hover)]',
                                                        )}
                                                    >
                                                        {isAdminPreview
                                                            ? 'Pratinjau Jadwal'
                                                            : 'Pesan Tiket'}
                                                    </Link>
                                                ) : (
                                                    <span className="inline-flex h-9 items-center justify-center rounded-[10px] border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-3.5 text-xs font-medium text-[var(--text-muted)]">
                                                        Segera Tayang
                                                    </span>
                                                )}

                                                <button
                                                    type="button"
                                                    onClick={() =>
                                                        setPreviewMovie(movie)
                                                    }
                                                    className="inline-flex h-9 cursor-pointer items-center justify-center rounded-[10px] border border-[var(--border-control)] bg-[var(--bg-elevated)] px-3 text-xs font-medium text-[var(--text-primary)] focus-ring transition-colors hover:border-[var(--border-control-hover)] hover:bg-[var(--bg-subtle)]"
                                                >
                                                    Detail
                                                </button>

                                                {hasTrailer && (
                                                    <button
                                                        type="button"
                                                        onClick={() =>
                                                            setTrailerMovie(
                                                                movie,
                                                            )
                                                        }
                                                        className="inline-flex h-9 cursor-pointer items-center justify-center rounded-[10px] border border-[var(--border-control)] bg-[var(--bg-elevated)] px-3 text-xs font-medium text-[var(--text-primary)] focus-ring transition-colors hover:border-[var(--border-control-hover)] hover:bg-[var(--bg-subtle)]"
                                                    >
                                                        Trailer
                                                    </button>
                                                )}
                                            </div>
                                        </div>
                                    </article>
                                );
                            })}
                        </div>
                    )}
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
                                        query: {
                                            movie: previewMovie.id,
                                            ...(selectedCinema !== ''
                                                ? {
                                                      cinema: Number(
                                                          selectedCinema,
                                                      ),
                                                  }
                                                : {}),
                                        },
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
                    <div className="grid grid-cols-1 gap-5 sm:grid-cols-[160px_1fr]">
                        <div className="relative aspect-[2/3] w-full overflow-hidden rounded-[14px] border border-[var(--border-subtle)] bg-[var(--bg-elevated)]">
                            {previewMovie.poster_url ? (
                                <img
                                    src={previewMovie.poster_url}
                                    alt={`Poster ${previewMovie.title}`}
                                    className="h-full w-full object-cover object-top"
                                />
                            ) : (
                                <div className="flex h-full w-full items-center justify-center p-3 text-center text-xs font-bold text-[var(--text-muted)]">
                                    {previewMovie.title}
                                </div>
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
