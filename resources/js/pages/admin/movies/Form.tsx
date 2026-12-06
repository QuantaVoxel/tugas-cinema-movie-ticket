import { Head, Link, useForm, useHttp } from '@inertiajs/react';
import {
    useEffect,
    useMemo,
    useState,
    type ChangeEvent,
    type FormEvent,
    type KeyboardEvent,
} from 'react';
import {
    lookup,
    trailers,
} from '@/actions/App/Http/Controllers/Admin/KinoCheckController';
import {
    index,
    store,
    update,
} from '@/actions/App/Http/Controllers/Admin/MovieController';
import { AdminShell } from '@/components/admin/AdminShell';
import { TrailerModal } from '@/components/cinema/TrailerModal';
import {
    Badge,
    Button,
    Card,
    CardContent,
    CardDescription,
    CardHeader,
    CardTitle,
    FileUploader,
    Input,
    Select,
    Skeleton,
    Textarea,
} from '@/components/ui';
import type {
    KinoCheckPreview,
    Movie,
    MovieSource,
    MovieStatus,
} from '@/types';

interface SelectOption {
    value: string;
    label: string;
}

interface FormProps {
    movie: Movie | null;
    statusOptions: SelectOption[];
    sourceOptions: SelectOption[];
}

type EntryMode = 'kinocheck' | 'manual';
type KinoCheckFeed = 'trending' | 'latest' | 'genre';
type LookupBy = 'tmdb_id' | 'imdb_id' | 'id';

type CastFormRow = {
    local_key: string;
    id: number | null;
    actor_name: string;
    role_name: string;
    avatar: File | null;
    existing_avatar_url: string | null;
    remove_avatar: boolean;
    sort_order: number;
};

type MovieFormData = {
    _method?: 'put';
    source: MovieSource;
    kinocheck_id: string;
    tmdb_id: string;
    imdb_id: string;
    title: string;
    release_year: string;
    release_date: string;
    duration_minutes: string;
    synopsis: string;
    poster: File | null;
    remove_poster: boolean;
    trailer_youtube_id: string;
    trailer_url: string;
    trailer_thumbnail_url: string;
    genres: string[];
    status: MovieStatus;
    casts: CastFormRow[];
};

interface TrailersApiResponse {
    items: KinoCheckPreview[];
    feed: KinoCheckFeed;
}

interface LookupApiResponse {
    movie: KinoCheckPreview;
}

const SUGGESTED_GENRES = [
    'Action',
    'Adventure',
    'Animation',
    'Biography',
    'Comedy',
    'Drama',
    'Horror',
    'Sci-Fi',
    'Thriller',
];

function parseErrorMessage(rawData: unknown, fallback: string): string {
    if (typeof rawData === 'string' && rawData.trim() !== '') {
        try {
            const parsed = JSON.parse(rawData) as { message?: unknown };
            if (typeof parsed.message === 'string' && parsed.message !== '') {
                return parsed.message;
            }
        } catch {
            return fallback;
        }
    }

    if (
        typeof rawData === 'object' &&
        rawData !== null &&
        'message' in rawData &&
        typeof (rawData as { message?: unknown }).message === 'string'
    ) {
        return (rawData as { message: string }).message;
    }

    return fallback;
}

function createEmptyCastRow(sortOrder: number): CastFormRow {
    return {
        local_key: `cast-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
        id: null,
        actor_name: '',
        role_name: '',
        avatar: null,
        existing_avatar_url: null,
        remove_avatar: false,
        sort_order: sortOrder,
    };
}

function CastAvatarThumb({
    file,
    existingUrl,
    actorName,
}: {
    file: File | null;
    existingUrl: string | null;
    actorName: string;
}) {
    const [objectUrl, setObjectUrl] = useState<string | null>(null);

    useEffect(() => {
        if (!file || !file.type.startsWith('image/')) {
            setObjectUrl(null);
            return;
        }

        const nextUrl = URL.createObjectURL(file);
        setObjectUrl(nextUrl);

        return () => {
            URL.revokeObjectURL(nextUrl);
        };
    }, [file]);

    const src = objectUrl ?? existingUrl;
    const initials = actorName.trim()
        ? actorName.trim().slice(0, 2).toUpperCase()
        : 'MC';

    return (
        <div className="flex h-11 w-11 shrink-0 items-center justify-center overflow-hidden rounded-full bg-[#F3F4F6] text-xs font-bold text-[#6B7078]">
            {src ? (
                <img
                    src={src}
                    alt={actorName || 'Avatar pemeran'}
                    className="h-full w-full object-cover"
                />
            ) : (
                initials
            )}
        </div>
    );
}

export default function AdminMovieForm({ movie, statusOptions }: FormProps) {
    const isEditing = movie !== null;

    const [entryMode, setEntryMode] = useState<EntryMode>(
        isEditing ? 'manual' : 'kinocheck',
    );
    const [genreInput, setGenreInput] = useState('');
    const [lookupBy, setLookupBy] = useState<LookupBy>('tmdb_id');
    const [lookupQuery, setLookupQuery] = useState('');
    const [activeFeed, setActiveFeed] = useState<KinoCheckFeed>('trending');
    const [genreFilter, setGenreFilter] = useState('');
    const [trailerItems, setTrailerItems] = useState<KinoCheckPreview[]>([]);
    const [lookupResult, setLookupResult] = useState<KinoCheckPreview | null>(
        null,
    );
    const [kinocheckError, setKinocheckError] = useState<string | null>(null);
    const [kinocheckNotice, setKinocheckNotice] = useState<string | null>(null);
    const [previewTrailer, setPreviewTrailer] = useState<{
        title: string;
        youtubeId: string | null;
    } | null>(null);

    const trailersHttp = useHttp<Record<string, never>, TrailersApiResponse>(
        {},
    );
    const lookupHttp = useHttp<Record<string, never>, LookupApiResponse>({});

    const initialCasts: CastFormRow[] = useMemo(() => {
        if (!movie?.casts || movie.casts.length === 0) {
            return [];
        }

        return movie.casts.map((cast, idx) => ({
            local_key: `cast-${cast.id}`,
            id: cast.id,
            actor_name: cast.actor_name,
            role_name: cast.role_name ?? '',
            avatar: null,
            existing_avatar_url: cast.avatar_url ?? null,
            remove_avatar: false,
            sort_order: cast.sort_order ?? idx,
        }));
    }, [movie]);

    const { data, setData, post, processing, errors, transform } =
        useForm<MovieFormData>({
            ...(isEditing ? { _method: 'put' as const } : {}),
            source: movie?.source ?? 'manual',
            kinocheck_id: movie?.kinocheck_id ?? '',
            tmdb_id: movie?.tmdb_id ? String(movie.tmdb_id) : '',
            imdb_id: movie?.imdb_id ?? '',
            title: movie?.title ?? '',
            release_year: movie?.release_year ? String(movie.release_year) : '',
            release_date: movie?.release_date ?? '',
            duration_minutes: movie?.duration_minutes
                ? String(movie.duration_minutes)
                : '',
            synopsis: movie?.synopsis ?? '',
            poster: null,
            remove_poster: false,
            trailer_youtube_id: movie?.trailer_youtube_id ?? '',
            trailer_url: movie?.trailer_url ?? '',
            trailer_thumbnail_url: movie?.trailer_thumbnail_url ?? '',
            genres: movie?.genres ?? [],
            status: movie?.status ?? 'draft',
            casts: initialCasts,
        });

    const fieldErrors = errors as Record<string, string | undefined>;

    const loadTrailers = (feed: KinoCheckFeed, genre = '') => {
        setKinocheckError(null);
        setActiveFeed(feed);

        const query: Record<string, string | number> = {
            feed,
            limit: 9,
            page: 1,
            language: 'en',
        };

        if (genre.trim() !== '') {
            query.genre = genre.trim();
        }

        trailersHttp
            .get(trailers.url({ query }), {
                onSuccess: (response) => {
                    setTrailerItems(response.items ?? []);
                    if ((response.items ?? []).length === 0) {
                        setKinocheckError(
                            'Tidak ada trailer film ditemukan dari KinoCheck untuk filter ini.',
                        );
                    }
                },
                onHttpException: (httpResponse) => {
                    setKinocheckError(
                        parseErrorMessage(
                            httpResponse.data,
                            'Gagal mengambil daftar trailer dari KinoCheck. Silakan gunakan Input Manual Tanpa KinoCheck.',
                        ),
                    );
                    return false;
                },
                onNetworkError: () => {
                    setKinocheckError(
                        'Koneksi ke KinoCheck API gagal. Silakan lanjutkan dengan Input Manual Tanpa KinoCheck.',
                    );
                    return false;
                },
            })
            .catch(() => undefined);
    };

    useEffect(() => {
        if (
            !isEditing &&
            entryMode === 'kinocheck' &&
            trailerItems.length === 0
        ) {
            loadTrailers('trending');
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    const handleLookupSubmit = (event: FormEvent) => {
        event.preventDefault();
        const trimmed = lookupQuery.trim();
        if (trimmed === '') {
            setKinocheckError(
                'Masukkan TMDB ID, IMDb ID, atau KinoCheck ID terlebih dahulu.',
            );
            return;
        }

        setKinocheckError(null);
        setKinocheckNotice(null);

        lookupHttp
            .get(
                lookup.url({
                    query: {
                        by: lookupBy,
                        query: trimmed,
                        language: 'en',
                    },
                }),
                {
                    onSuccess: (response) => {
                        setLookupResult(response.movie);
                    },
                    onError: (validationErrors) => {
                        const firstError = Object.values(validationErrors)[0];
                        setKinocheckError(
                            typeof firstError === 'string'
                                ? firstError
                                : 'ID pencarian KinoCheck tidak valid.',
                        );
                    },
                    onHttpException: (httpResponse) => {
                        setLookupResult(null);
                        setKinocheckError(
                            parseErrorMessage(
                                httpResponse.data,
                                'Film tidak ditemukan atau KinoCheck API sedang bermasalah. Gunakan Input Manual Tanpa KinoCheck.',
                            ),
                        );
                        return false;
                    },
                    onNetworkError: () => {
                        setLookupResult(null);
                        setKinocheckError(
                            'Koneksi ke KinoCheck API timeout. Silakan gunakan Input Manual Tanpa KinoCheck.',
                        );
                        return false;
                    },
                },
            )
            .catch(() => undefined);
    };

    const applyKinoCheckMetadata = (preview: KinoCheckPreview) => {
        setData((prev) => ({
            ...prev,
            source: 'kinocheck',
            kinocheck_id: preview.kinocheck_id || prev.kinocheck_id,
            tmdb_id:
                preview.tmdb_id !== null
                    ? String(preview.tmdb_id)
                    : prev.tmdb_id,
            imdb_id: preview.imdb_id ?? prev.imdb_id,
            title: preview.title || prev.title,
            release_year:
                preview.release_year !== null
                    ? String(preview.release_year)
                    : prev.release_year,
            release_date: preview.release_date ?? prev.release_date,
            genres: preview.genres.length > 0 ? preview.genres : prev.genres,
            trailer_youtube_id:
                preview.trailer_youtube_id ?? prev.trailer_youtube_id,
            trailer_url: preview.trailer_url ?? prev.trailer_url,
            trailer_thumbnail_url:
                preview.trailer_thumbnail_url ?? prev.trailer_thumbnail_url,
        }));

        setKinocheckNotice(
            `Metadata "${preview.title}" dari KinoCheck berhasil diisikan. Lengkapi Sinopsis, Durasi, Poster Vertikal, dan Daftar Pemeran di bawah.`,
        );
    };

    const handleSelectTrailerCard = (item: KinoCheckPreview) => {
        applyKinoCheckMetadata(item);

        if (!item.kinocheck_id) {
            return;
        }

        // Enrich with /movies?id=... for canonical movie title and release date; keep trailer data if it fails.
        lookupHttp
            .get(
                lookup.url({
                    query: {
                        by: 'id',
                        query: item.kinocheck_id,
                        language: 'en',
                    },
                }),
                {
                    onSuccess: (response) => {
                        applyKinoCheckMetadata(response.movie);
                        setLookupResult(response.movie);
                    },
                    onHttpException: () => false,
                    onNetworkError: () => false,
                },
            )
            .catch(() => undefined);
    };

    const switchToManualMode = () => {
        setEntryMode('manual');
        if (!data.kinocheck_id.trim()) {
            setData('source', 'manual');
        }
    };

    const handleAddGenre = (rawGenre: string) => {
        const parts = rawGenre
            .split(',')
            .map((part) => part.trim())
            .filter((part) => part !== '');

        if (parts.length === 0) {
            return;
        }

        const merged = Array.from(new Set([...data.genres, ...parts]));
        setData('genres', merged);
        setGenreInput('');
    };

    const handleGenreKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
        if (event.key === 'Enter' || event.key === ',') {
            event.preventDefault();
            handleAddGenre(genreInput);
        }
    };

    const handleRemoveGenre = (genreToRemove: string) => {
        setData(
            'genres',
            data.genres.filter((item) => item !== genreToRemove),
        );
    };

    const handleAddCastRow = () => {
        setData('casts', [
            ...data.casts,
            createEmptyCastRow(data.casts.length),
        ]);
    };

    const handleRemoveCastRow = (localKey: string) => {
        const filtered = data.casts
            .filter((row) => row.local_key !== localKey)
            .map((row, idx) => ({ ...row, sort_order: idx }));
        setData('casts', filtered);
    };

    const updateCastRow = (localKey: string, patch: Partial<CastFormRow>) => {
        setData(
            'casts',
            data.casts.map((row) =>
                row.local_key === localKey ? { ...row, ...patch } : row,
            ),
        );
    };

    const handleCastAvatarInput = (
        localKey: string,
        event: ChangeEvent<HTMLInputElement>,
    ) => {
        const file = event.target.files?.[0] ?? null;
        if (!file) {
            return;
        }
        updateCastRow(localKey, {
            avatar: file,
            remove_avatar: false,
        });
    };

    const handleSubmit = (event: FormEvent) => {
        event.preventDefault();

        transform((current) => ({
            ...current,
            casts: current.casts
                .filter((row) => row.actor_name.trim() !== '')
                .map((row, idx) => ({
                    id: row.id,
                    actor_name: row.actor_name.trim(),
                    role_name: row.role_name.trim(),
                    avatar: row.avatar,
                    remove_avatar: row.remove_avatar,
                    sort_order: idx,
                })),
        }));

        const targetUrl = isEditing ? update.url(movie.id) : store.url();

        post(targetUrl, {
            forceFormData: true,
            preserveScroll: true,
        });
    };

    const hasSynopsis = data.synopsis.trim() !== '';
    const hasDuration =
        data.duration_minutes.trim() !== '' &&
        Number(data.duration_minutes) > 0;
    const hasPoster =
        data.poster !== null ||
        (Boolean(movie?.poster_url) && !data.remove_poster);
    const filledCastCount = data.casts.filter(
        (row) => row.actor_name.trim() !== '',
    ).length;
    const canPublishNowPlaying = hasSynopsis && hasDuration && hasPoster;

    return (
        <AdminShell
            title={isEditing ? `Edit Film: ${movie.title}` : 'Tambah Film'}
            subtitle="Tarik metadata & trailer dari KinoCheck API atau isi seluruh detail film secara manual."
            activeNav="movies"
            actions={
                <Link
                    href={index.url()}
                    className="inline-flex h-10 items-center justify-center rounded-[12px] border border-[#E6E8EB] bg-white px-4 text-xs font-semibold text-[#23262D] transition-colors hover:bg-[#F8F8F9]"
                >
                    Kembali ke Daftar Film
                </Link>
            }
        >
            <Head
                title={
                    isEditing
                        ? `Edit ${movie.title} — Admin`
                        : 'Tambah Film — Admin'
                }
            />

            {/* Switcher Mode KinoCheck vs Input Manual */}
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-[18px] border border-[#EEF0F2] bg-white p-2 shadow-[0_4px_16px_rgba(30,40,60,0.04)]">
                <div className="flex flex-wrap items-center gap-2">
                    <button
                        type="button"
                        onClick={() => setEntryMode('kinocheck')}
                        className={`cursor-pointer rounded-[12px] px-4 py-2.5 text-xs font-semibold transition-all ${
                            entryMode === 'kinocheck'
                                ? 'bg-[#6DBFE6] text-white shadow-[0_6px_16px_rgba(109,191,230,0.32)]'
                                : 'bg-[#F3F4F6] text-[#6B7078] hover:text-[#23262D]'
                        }`}
                    >
                        Cari &amp; Tarik KinoCheck API
                    </button>
                    <button
                        type="button"
                        onClick={switchToManualMode}
                        className={`cursor-pointer rounded-[12px] px-4 py-2.5 text-xs font-semibold transition-all ${
                            entryMode === 'manual'
                                ? 'bg-[#23262D] text-white'
                                : 'bg-[#F3F4F6] text-[#6B7078] hover:text-[#23262D]'
                        }`}
                    >
                        Input Manual Tanpa KinoCheck
                    </button>
                </div>

                <div className="flex items-center gap-2 px-2">
                    <span className="text-[11px] text-[#8A8F98]">Sumber:</span>
                    <Badge
                        variant={
                            data.source === 'kinocheck' ? 'blue' : 'neutral'
                        }
                    >
                        {data.source === 'kinocheck' ? 'KinoCheck' : 'Manual'}
                    </Badge>
                </div>
            </div>

            {/* Panel KinoCheck API */}
            {entryMode === 'kinocheck' && (
                <Card>
                    <CardHeader className="border-b border-[#EEF0F2] pb-4">
                        <div>
                            <CardTitle>Integrasi KinoCheck API</CardTitle>
                            <CardDescription>
                                Cari berdasarkan TMDB ID, IMDb ID, atau
                                KinoCheck ID, atau pilih dari daftar film
                                trending/terbaru (di-cache di server).
                            </CardDescription>
                        </div>
                        <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            onClick={switchToManualMode}
                        >
                            Input Manual Tanpa KinoCheck
                        </Button>
                    </CardHeader>

                    <CardContent className="space-y-5 pt-5">
                        {/* Form Lookup ID */}
                        <form
                            onSubmit={handleLookupSubmit}
                            className="grid grid-cols-1 gap-3 rounded-[16px] bg-[#F8F8F9] p-4 sm:grid-cols-12 sm:items-end"
                        >
                            <div className="sm:col-span-3">
                                <Select
                                    label="Cari Berdasarkan"
                                    value={lookupBy}
                                    onChange={(e) =>
                                        setLookupBy(e.target.value as LookupBy)
                                    }
                                >
                                    <option value="tmdb_id">TMDB ID</option>
                                    <option value="imdb_id">IMDb ID</option>
                                    <option value="id">KinoCheck ID</option>
                                </Select>
                            </div>
                            <div className="sm:col-span-6">
                                <Input
                                    label="Nilai ID Film"
                                    value={lookupQuery}
                                    onChange={(e) =>
                                        setLookupQuery(e.target.value)
                                    }
                                    placeholder={
                                        lookupBy === 'tmdb_id'
                                            ? 'Contoh: 359724'
                                            : lookupBy === 'imdb_id'
                                              ? 'Contoh: tt1950186'
                                              : 'Contoh: afx'
                                    }
                                />
                            </div>
                            <div className="sm:col-span-3">
                                <Button
                                    type="submit"
                                    variant="accent"
                                    isLoading={lookupHttp.processing}
                                    className="w-full"
                                >
                                    Cari di KinoCheck
                                </Button>
                            </div>
                        </form>

                        {/* Banner Error + Fallback Manual */}
                        {kinocheckError && (
                            <div
                                role="alert"
                                className="flex flex-col justify-between gap-3 rounded-[16px] border border-[#E8402F]/25 bg-[#FFF5F4] p-4 sm:flex-row sm:items-center"
                            >
                                <div className="space-y-1">
                                    <p className="text-xs font-bold text-[#B83225]">
                                        KinoCheck API Tidak Tersedia / Miss
                                    </p>
                                    <p className="text-xs text-[#6B7078]">
                                        {kinocheckError}
                                    </p>
                                </div>
                                <Button
                                    type="button"
                                    variant="primary"
                                    size="sm"
                                    onClick={switchToManualMode}
                                    className="shrink-0"
                                >
                                    Lanjutkan dengan Input Manual
                                </Button>
                            </div>
                        )}

                        {kinocheckNotice && (
                            <div
                                role="status"
                                className="rounded-[14px] border border-[#6DBFE6]/40 bg-[#6DBFE6]/10 px-4 py-3 text-xs font-medium text-[#1D7FA8]"
                            >
                                {kinocheckNotice}
                            </div>
                        )}

                        {/* Hasil Lookup Spesifik */}
                        {lookupResult && (
                            <div className="rounded-[18px] border border-[#6DBFE6]/40 bg-[#F8FBFE] p-4">
                                <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                                    <div className="flex items-start gap-4">
                                        {lookupResult.trailer_thumbnail_url && (
                                            <img
                                                src={
                                                    lookupResult.trailer_thumbnail_url
                                                }
                                                alt={lookupResult.title}
                                                className="h-20 w-36 shrink-0 rounded-[12px] object-cover"
                                            />
                                        )}
                                        <div className="space-y-1">
                                            <div className="flex flex-wrap items-center gap-2">
                                                <h3 className="text-sm font-bold text-[#23262D]">
                                                    {lookupResult.title}
                                                </h3>
                                                {lookupResult.release_year && (
                                                    <span className="text-xs text-[#8A8F98]">
                                                        (
                                                        {
                                                            lookupResult.release_year
                                                        }
                                                        )
                                                    </span>
                                                )}
                                                {lookupResult.already_imported && (
                                                    <Badge variant="warning">
                                                        Sudah ada di katalog
                                                    </Badge>
                                                )}
                                            </div>
                                            <p className="text-xs text-[#6B7078]">
                                                {lookupResult.genres.join(
                                                    ', ',
                                                ) || 'Genre tidak tersedia'}
                                            </p>
                                            <p className="text-[11px] text-[#8A8F98]">
                                                KinoCheck:{' '}
                                                {lookupResult.kinocheck_id ||
                                                    '—'}{' '}
                                                · TMDB:{' '}
                                                {lookupResult.tmdb_id ?? '—'} ·
                                                IMDb:{' '}
                                                {lookupResult.imdb_id ?? '—'}
                                            </p>
                                        </div>
                                    </div>

                                    <div className="flex flex-wrap items-center gap-2">
                                        {lookupResult.trailer_youtube_id && (
                                            <Button
                                                type="button"
                                                variant="outline"
                                                size="sm"
                                                onClick={() =>
                                                    setPreviewTrailer({
                                                        title: lookupResult.title,
                                                        youtubeId:
                                                            lookupResult.trailer_youtube_id,
                                                    })
                                                }
                                            >
                                                Putar Trailer
                                            </Button>
                                        )}
                                        <Button
                                            type="button"
                                            variant="primary"
                                            size="sm"
                                            onClick={() =>
                                                applyKinoCheckMetadata(
                                                    lookupResult,
                                                )
                                            }
                                        >
                                            Pilih &amp; Isi Form
                                        </Button>
                                    </div>
                                </div>
                            </div>
                        )}

                        {/* Jelajah Trending / Latest / Genre */}
                        <div className="space-y-3 border-t border-[#EEF0F2] pt-4">
                            <div className="flex flex-wrap items-center justify-between gap-3">
                                <div className="flex flex-wrap items-center gap-2">
                                    <Button
                                        type="button"
                                        size="sm"
                                        variant={
                                            activeFeed === 'trending' &&
                                            genreFilter === ''
                                                ? 'accent'
                                                : 'secondary'
                                        }
                                        onClick={() => {
                                            setGenreFilter('');
                                            loadTrailers('trending');
                                        }}
                                    >
                                        Trending
                                    </Button>
                                    <Button
                                        type="button"
                                        size="sm"
                                        variant={
                                            activeFeed === 'latest' &&
                                            genreFilter === ''
                                                ? 'accent'
                                                : 'secondary'
                                        }
                                        onClick={() => {
                                            setGenreFilter('');
                                            loadTrailers('latest');
                                        }}
                                    >
                                        Terbaru (Movie)
                                    </Button>
                                </div>

                                <div className="flex items-center gap-2">
                                    <input
                                        type="text"
                                        value={genreFilter}
                                        onChange={(e) =>
                                            setGenreFilter(e.target.value)
                                        }
                                        placeholder="Filter genre (mis. Action)"
                                        className="h-9 rounded-[10px] border border-[#E6E8EB] bg-white px-3 text-xs text-[#23262D] placeholder:text-[#8A8F98] focus:border-[#6DBFE6] focus:outline-none"
                                    />
                                    <Button
                                        type="button"
                                        size="sm"
                                        variant="outline"
                                        onClick={() =>
                                            loadTrailers('genre', genreFilter)
                                        }
                                    >
                                        Filter Genre
                                    </Button>
                                </div>
                            </div>

                            {trailersHttp.processing ? (
                                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                                    {[1, 2, 3].map((item) => (
                                        <div
                                            key={item}
                                            className="space-y-2 rounded-[16px] border border-[#EEF0F2] p-3"
                                        >
                                            <Skeleton className="h-32 w-full rounded-[12px]" />
                                            <Skeleton className="h-4 w-3/4" />
                                            <Skeleton className="h-3 w-1/2" />
                                        </div>
                                    ))}
                                </div>
                            ) : (
                                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                                    {trailerItems.map((item) => (
                                        <div
                                            key={`${item.kinocheck_id}-${item.trailer_youtube_id ?? item.title}`}
                                            className="flex flex-col justify-between rounded-[16px] border border-[#EEF0F2] bg-white p-3 transition-shadow hover:shadow-[0_10px_25px_rgba(30,40,60,0.08)]"
                                        >
                                            <div className="space-y-2.5">
                                                <div className="relative aspect-video w-full overflow-hidden rounded-[12px] bg-[#F3F4F6]">
                                                    {item.trailer_thumbnail_url ? (
                                                        <img
                                                            src={
                                                                item.trailer_thumbnail_url
                                                            }
                                                            alt={item.title}
                                                            className="h-full w-full object-cover"
                                                        />
                                                    ) : (
                                                        <div className="flex h-full w-full items-center justify-center text-xs text-[#8A8F98]">
                                                            Tanpa Thumbnail
                                                        </div>
                                                    )}
                                                    {item.already_imported && (
                                                        <span className="absolute top-2 right-2 rounded-[8px] bg-white/95 px-2 py-0.5 text-[10px] font-semibold text-[#1D7FA8] shadow-sm">
                                                            Sudah di Katalog
                                                        </span>
                                                    )}
                                                </div>

                                                <div>
                                                    <h4 className="line-clamp-1 text-xs font-bold text-[#23262D]">
                                                        {item.title}
                                                    </h4>
                                                    <p className="mt-0.5 line-clamp-1 text-[11px] text-[#8A8F98]">
                                                        {item.release_year
                                                            ? `${item.release_year} · `
                                                            : ''}
                                                        {item.genres.join(
                                                            ', ',
                                                        ) || 'Movie'}
                                                    </p>
                                                </div>
                                            </div>

                                            <div className="mt-3 flex items-center gap-2">
                                                {item.trailer_youtube_id && (
                                                    <Button
                                                        type="button"
                                                        variant="outline"
                                                        size="sm"
                                                        onClick={() =>
                                                            setPreviewTrailer({
                                                                title: item.title,
                                                                youtubeId:
                                                                    item.trailer_youtube_id,
                                                            })
                                                        }
                                                    >
                                                        Preview
                                                    </Button>
                                                )}
                                                <Button
                                                    type="button"
                                                    variant="secondary"
                                                    size="sm"
                                                    className="flex-1"
                                                    onClick={() =>
                                                        handleSelectTrailerCard(
                                                            item,
                                                        )
                                                    }
                                                >
                                                    Pilih &amp; Isi Form
                                                </Button>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            )}
                        </div>
                    </CardContent>
                </Card>
            )}

            {/* Checklist 4 Atribut Lokal Wajib untuk Now Playing */}
            <Card surface="soft">
                <CardContent className="p-4 sm:p-5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                        <div>
                            <h2 className="text-xs font-bold text-[#23262D]">
                                Kelengkapan Data Lokal untuk Publikasi{' '}
                                <span className="text-[#1D7FA8]">
                                    Now Playing
                                </span>
                            </h2>
                            <p className="mt-0.5 text-[11px] text-[#8A8F98]">
                                KinoCheck tidak menyediakan sinopsis, durasi,
                                poster vertikal, dan pemeran. Status{' '}
                                <strong>Draft</strong> /{' '}
                                <strong>Coming Soon</strong> tetap bisa disimpan
                                sebelum data lengkap.
                            </p>
                        </div>
                        <Badge
                            variant={
                                canPublishNowPlaying ? 'success' : 'warning'
                            }
                        >
                            {canPublishNowPlaying
                                ? 'Siap Now Playing'
                                : 'Hanya Draft / Coming Soon'}
                        </Badge>
                    </div>

                    <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
                        <div className="rounded-[12px] bg-white px-3 py-2 text-xs">
                            <span className="font-semibold text-[#23262D]">
                                1. Sinopsis
                            </span>
                            <p
                                className={
                                    hasSynopsis
                                        ? 'text-[11px] text-emerald-700'
                                        : 'text-[11px] text-amber-700'
                                }
                            >
                                {hasSynopsis ? 'Lengkap' : 'Belum diisi'}
                            </p>
                        </div>
                        <div className="rounded-[12px] bg-white px-3 py-2 text-xs">
                            <span className="font-semibold text-[#23262D]">
                                2. Durasi (&gt;0 mnt)
                            </span>
                            <p
                                className={
                                    hasDuration
                                        ? 'text-[11px] text-emerald-700'
                                        : 'text-[11px] text-amber-700'
                                }
                            >
                                {hasDuration
                                    ? `${data.duration_minutes} menit`
                                    : 'Belum diisi'}
                            </p>
                        </div>
                        <div className="rounded-[12px] bg-white px-3 py-2 text-xs">
                            <span className="font-semibold text-[#23262D]">
                                3. Poster Vertikal
                            </span>
                            <p
                                className={
                                    hasPoster
                                        ? 'text-[11px] text-emerald-700'
                                        : 'text-[11px] text-amber-700'
                                }
                            >
                                {hasPoster ? 'Tersedia' : 'Belum diunggah'}
                            </p>
                        </div>
                        <div className="rounded-[12px] bg-white px-3 py-2 text-xs">
                            <span className="font-semibold text-[#23262D]">
                                4. Full Cast
                            </span>
                            <p className="text-[11px] text-[#6B7078]">
                                {filledCastCount > 0
                                    ? `${filledCastCount} pemeran`
                                    : 'Opsional (disarankan)'}
                            </p>
                        </div>
                    </div>
                </CardContent>
            </Card>

            {/* Form Utama Film */}
            <form onSubmit={handleSubmit} className="space-y-5">
                <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
                    {/* Kolom Kiri: Metadata Film */}
                    <Card className="lg:col-span-8">
                        <CardHeader>
                            <div>
                                <CardTitle>Informasi Utama Film</CardTitle>
                                <CardDescription>
                                    Data ini disimpan di database lokal dan
                                    ditampilkan pada layar pemesanan pembeli.
                                </CardDescription>
                            </div>
                        </CardHeader>
                        <CardContent className="space-y-4">
                            <div className="grid grid-cols-1 gap-4 sm:grid-cols-12">
                                <div className="sm:col-span-8">
                                    <Input
                                        label="Judul Film *"
                                        value={data.title}
                                        onChange={(e) =>
                                            setData('title', e.target.value)
                                        }
                                        error={errors.title}
                                        placeholder="Contoh: Ford v Ferrari"
                                        required
                                    />
                                </div>
                                <div className="sm:col-span-4">
                                    <Select
                                        label="Status Publikasi *"
                                        value={data.status}
                                        onChange={(e) =>
                                            setData(
                                                'status',
                                                e.target.value as MovieStatus,
                                            )
                                        }
                                        error={errors.status}
                                    >
                                        {statusOptions.map((opt) => (
                                            <option
                                                key={opt.value}
                                                value={opt.value}
                                            >
                                                {opt.label}
                                            </option>
                                        ))}
                                    </Select>
                                </div>
                            </div>

                            {data.status === 'now_playing' &&
                                !canPublishNowPlaying && (
                                    <div
                                        role="alert"
                                        className="rounded-[12px] border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-xs text-amber-900"
                                    >
                                        Status <strong>Now Playing</strong>{' '}
                                        membutuhkan Sinopsis, Durasi (&gt; 0
                                        menit), dan Poster Vertikal. Lengkapi
                                        ketiganya atau simpan sebagai{' '}
                                        <strong>Draft</strong> /{' '}
                                        <strong>Coming Soon</strong> terlebih
                                        dahulu.
                                    </div>
                                )}

                            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                                <Input
                                    label="Durasi (Menit)"
                                    type="number"
                                    min={1}
                                    max={600}
                                    value={data.duration_minutes}
                                    onChange={(e) =>
                                        setData(
                                            'duration_minutes',
                                            e.target.value,
                                        )
                                    }
                                    error={errors.duration_minutes}
                                    hint="Wajib > 0 untuk Now Playing"
                                    placeholder="152"
                                />
                                <Input
                                    label="Tanggal Rilis"
                                    type="date"
                                    value={data.release_date}
                                    onChange={(e) =>
                                        setData('release_date', e.target.value)
                                    }
                                    error={errors.release_date}
                                />
                                <Input
                                    label="Tahun Rilis"
                                    type="number"
                                    min={1900}
                                    max={2100}
                                    value={data.release_year}
                                    onChange={(e) =>
                                        setData('release_year', e.target.value)
                                    }
                                    error={errors.release_year}
                                    placeholder="2019"
                                />
                            </div>

                            {/* Genre Tags */}
                            <div className="space-y-2">
                                <label className="block text-xs font-medium text-[#23262D]">
                                    Genre
                                </label>
                                <div className="flex gap-2">
                                    <input
                                        type="text"
                                        value={genreInput}
                                        onChange={(e) =>
                                            setGenreInput(e.target.value)
                                        }
                                        onKeyDown={handleGenreKeyDown}
                                        placeholder="Ketik genre lalu Enter (mis. Action, Drama)"
                                        className="h-11 flex-1 rounded-[12px] border border-[#E6E8EB] bg-white px-3.5 text-sm text-[#23262D] placeholder:text-[#8A8F98] focus:border-[#6DBFE6] focus:outline-2 focus:outline-offset-2 focus:outline-[#6DBFE6]"
                                    />
                                    <Button
                                        type="button"
                                        variant="secondary"
                                        onClick={() =>
                                            handleAddGenre(genreInput)
                                        }
                                    >
                                        Tambah
                                    </Button>
                                </div>

                                {data.genres.length > 0 && (
                                    <div className="flex flex-wrap gap-1.5 pt-1">
                                        {data.genres.map((genre) => (
                                            <span
                                                key={genre}
                                                className="inline-flex items-center gap-1.5 rounded-[8px] bg-[#6DBFE6]/18 px-2.5 py-1 text-xs font-medium text-[#1D7FA8]"
                                            >
                                                {genre}
                                                <button
                                                    type="button"
                                                    onClick={() =>
                                                        handleRemoveGenre(genre)
                                                    }
                                                    aria-label={`Hapus genre ${genre}`}
                                                    className="cursor-pointer rounded-full px-1 text-[#1D7FA8] hover:bg-[#6DBFE6]/25"
                                                >
                                                    ×
                                                </button>
                                            </span>
                                        ))}
                                    </div>
                                )}

                                <div className="flex flex-wrap items-center gap-1.5">
                                    <span className="text-[11px] text-[#8A8F98]">
                                        Saran:
                                    </span>
                                    {SUGGESTED_GENRES.filter(
                                        (item) => !data.genres.includes(item),
                                    ).map((genre) => (
                                        <button
                                            key={genre}
                                            type="button"
                                            onClick={() =>
                                                handleAddGenre(genre)
                                            }
                                            className="cursor-pointer rounded-[8px] bg-[#F3F4F6] px-2 py-0.5 text-[11px] text-[#6B7078] transition-colors hover:bg-[#E8E9EC] hover:text-[#23262D]"
                                        >
                                            + {genre}
                                        </button>
                                    ))}
                                </div>
                                {errors.genres && (
                                    <p className="text-xs font-medium text-[#B83225]">
                                        {errors.genres}
                                    </p>
                                )}
                            </div>

                            <Textarea
                                label="Sinopsis"
                                value={data.synopsis}
                                onChange={(e) =>
                                    setData('synopsis', e.target.value)
                                }
                                error={errors.synopsis}
                                hint="Wajib diisi sebelum status Now Playing."
                                rows={4}
                                placeholder="Tuliskan ringkasan cerita film untuk panel detail pembeli..."
                            />

                            {/* Trailer & Referensi Eksternal */}
                            <div className="space-y-3 rounded-[16px] bg-[#F8F8F9] p-4">
                                <div className="flex items-center justify-between gap-2">
                                    <p className="text-xs font-bold text-[#23262D]">
                                        Trailer YouTube &amp; ID Referensi
                                    </p>
                                    {data.trailer_youtube_id && (
                                        <Button
                                            type="button"
                                            variant="outline"
                                            size="sm"
                                            onClick={() =>
                                                setPreviewTrailer({
                                                    title:
                                                        data.title ||
                                                        'Preview Trailer',
                                                    youtubeId:
                                                        data.trailer_youtube_id,
                                                })
                                            }
                                        >
                                            Putar Trailer
                                        </Button>
                                    )}
                                </div>

                                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                                    <Input
                                        label="YouTube Video ID / URL"
                                        value={data.trailer_youtube_id}
                                        onChange={(e) =>
                                            setData(
                                                'trailer_youtube_id',
                                                e.target.value,
                                            )
                                        }
                                        error={errors.trailer_youtube_id}
                                        placeholder="Contoh: zyYgDtY2AMY"
                                    />
                                    <Input
                                        label="URL Thumbnail Trailer (16:9)"
                                        value={data.trailer_thumbnail_url}
                                        onChange={(e) =>
                                            setData(
                                                'trailer_thumbnail_url',
                                                e.target.value,
                                            )
                                        }
                                        error={errors.trailer_thumbnail_url}
                                        placeholder="https://i.ytimg.com/..."
                                    />
                                </div>

                                <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                                    <Input
                                        label="KinoCheck ID"
                                        value={data.kinocheck_id}
                                        onChange={(e) =>
                                            setData(
                                                'kinocheck_id',
                                                e.target.value,
                                            )
                                        }
                                        error={errors.kinocheck_id}
                                        placeholder="Opsional"
                                    />
                                    <Input
                                        label="TMDB ID"
                                        type="number"
                                        value={data.tmdb_id}
                                        onChange={(e) =>
                                            setData('tmdb_id', e.target.value)
                                        }
                                        error={errors.tmdb_id}
                                        placeholder="Opsional"
                                    />
                                    <Input
                                        label="IMDb ID"
                                        value={data.imdb_id}
                                        onChange={(e) =>
                                            setData('imdb_id', e.target.value)
                                        }
                                        error={errors.imdb_id}
                                        placeholder="tt..."
                                    />
                                </div>
                            </div>
                        </CardContent>
                    </Card>

                    {/* Kolom Kanan: Poster Vertikal */}
                    <div className="space-y-5 lg:col-span-4">
                        <Card>
                            <CardHeader>
                                <div>
                                    <CardTitle>Poster Vertikal</CardTitle>
                                    <CardDescription>
                                        Rasio 2:3 untuk panel detail pembeli.
                                        JPEG, PNG, WebP maks. 2 MB.
                                    </CardDescription>
                                </div>
                            </CardHeader>
                            <CardContent className="space-y-3">
                                <FileUploader
                                    label="Upload Poster Film"
                                    accept="image/jpeg,image/png,image/webp"
                                    maxSizeMb={2}
                                    value={data.poster}
                                    existingPreviewUrl={
                                        data.remove_poster
                                            ? null
                                            : (movie?.poster_url ?? null)
                                    }
                                    onChange={(file) => {
                                        setData((prev) => ({
                                            ...prev,
                                            poster: file,
                                            remove_poster: false,
                                        }));
                                    }}
                                    error={errors.poster}
                                    hint="Wajib diisi sebelum film dipublikasikan sebagai Now Playing."
                                />

                                {movie?.poster_url &&
                                    !data.poster &&
                                    !data.remove_poster && (
                                        <Button
                                            type="button"
                                            variant="ghost"
                                            size="sm"
                                            onClick={() =>
                                                setData('remove_poster', true)
                                            }
                                            className="w-full text-[#B83225] hover:bg-[#FFF5F4]"
                                        >
                                            Hapus Poster Saat Ini
                                        </Button>
                                    )}

                                {data.remove_poster && (
                                    <div className="flex items-center justify-between rounded-[10px] bg-[#F8F8F9] px-3 py-2 text-xs text-[#6B7078]">
                                        <span>
                                            Poster akan dihapus saat disimpan.
                                        </span>
                                        <button
                                            type="button"
                                            onClick={() =>
                                                setData('remove_poster', false)
                                            }
                                            className="cursor-pointer font-semibold text-[#1D7FA8]"
                                        >
                                            Batalkan
                                        </button>
                                    </div>
                                )}
                            </CardContent>
                        </Card>

                        {data.trailer_thumbnail_url && (
                            <Card>
                                <CardHeader>
                                    <CardTitle>
                                        Preview Thumbnail 16:9
                                    </CardTitle>
                                </CardHeader>
                                <CardContent>
                                    <img
                                        src={data.trailer_thumbnail_url}
                                        alt="Thumbnail trailer"
                                        className="aspect-video w-full rounded-[14px] object-cover"
                                    />
                                </CardContent>
                            </Card>
                        )}
                    </div>
                </div>

                {/* Daftar Pemeran (Full Cast) */}
                <Card>
                    <CardHeader>
                        <div>
                            <CardTitle>Daftar Pemeran (Full Cast)</CardTitle>
                            <CardDescription>
                                Tambahkan aktor/aktris dan foto avatar (maks. 1
                                MB per foto, JPEG/PNG/WebP).
                            </CardDescription>
                        </div>
                        <Button
                            type="button"
                            variant="secondary"
                            size="sm"
                            onClick={handleAddCastRow}
                        >
                            + Tambah Pemeran
                        </Button>
                    </CardHeader>
                    <CardContent className="space-y-3">
                        {data.casts.length === 0 ? (
                            <div className="rounded-[16px] border border-dashed border-[#D5D8DD] bg-[#F8F8F9] px-4 py-6 text-center text-xs text-[#8A8F98]">
                                Belum ada pemeran ditambahkan. Klik{' '}
                                <strong>+ Tambah Pemeran</strong> untuk mengisi
                                kartu Full Cast.
                            </div>
                        ) : (
                            data.casts.map((castRow, idx) => {
                                const actorError =
                                    fieldErrors[`casts.${idx}.actor_name`];
                                const roleError =
                                    fieldErrors[`casts.${idx}.role_name`];
                                const avatarError =
                                    fieldErrors[`casts.${idx}.avatar`];

                                return (
                                    <div
                                        key={castRow.local_key}
                                        className="grid grid-cols-1 gap-3 rounded-[16px] border border-[#EEF0F2] bg-[#F8F8F9] p-3.5 sm:grid-cols-12 sm:items-start"
                                    >
                                        <div className="flex items-center gap-3 sm:col-span-4">
                                            <CastAvatarThumb
                                                file={castRow.avatar}
                                                existingUrl={
                                                    castRow.remove_avatar
                                                        ? null
                                                        : castRow.existing_avatar_url
                                                }
                                                actorName={castRow.actor_name}
                                            />
                                            <Input
                                                label={`Nama Aktor #${idx + 1} *`}
                                                value={castRow.actor_name}
                                                onChange={(e) =>
                                                    updateCastRow(
                                                        castRow.local_key,
                                                        {
                                                            actor_name:
                                                                e.target.value,
                                                        },
                                                    )
                                                }
                                                error={actorError}
                                                placeholder="Christian Bale"
                                                containerClassName="flex-1"
                                            />
                                        </div>

                                        <div className="sm:col-span-3">
                                            <Input
                                                label="Peran / Karakter"
                                                value={castRow.role_name}
                                                onChange={(e) =>
                                                    updateCastRow(
                                                        castRow.local_key,
                                                        {
                                                            role_name:
                                                                e.target.value,
                                                        },
                                                    )
                                                }
                                                error={roleError}
                                                placeholder="Ken Miles"
                                            />
                                        </div>

                                        <div className="space-y-1.5 sm:col-span-3">
                                            <label className="block text-xs font-medium text-[#23262D]">
                                                Foto Avatar (Maks. 1 MB)
                                            </label>
                                            <input
                                                type="file"
                                                accept="image/jpeg,image/png,image/webp"
                                                onChange={(e) =>
                                                    handleCastAvatarInput(
                                                        castRow.local_key,
                                                        e,
                                                    )
                                                }
                                                className="block w-full cursor-pointer rounded-[10px] border border-[#E6E8EB] bg-white px-2.5 py-2 text-xs text-[#6B7078] file:mr-2 file:cursor-pointer file:rounded-[6px] file:border-0 file:bg-[#F3F4F6] file:px-2.5 file:py-1 file:text-xs file:font-medium file:text-[#23262D]"
                                            />
                                            {castRow.existing_avatar_url &&
                                                !castRow.avatar &&
                                                !castRow.remove_avatar && (
                                                    <button
                                                        type="button"
                                                        onClick={() =>
                                                            updateCastRow(
                                                                castRow.local_key,
                                                                {
                                                                    remove_avatar: true,
                                                                },
                                                            )
                                                        }
                                                        className="cursor-pointer text-[11px] font-medium text-[#B83225]"
                                                    >
                                                        Hapus foto saat ini
                                                    </button>
                                                )}
                                            {avatarError && (
                                                <p className="text-xs font-medium text-[#B83225]">
                                                    {avatarError}
                                                </p>
                                            )}
                                        </div>

                                        <div className="flex items-end justify-end sm:col-span-2 sm:pt-6">
                                            <Button
                                                type="button"
                                                variant="ghost"
                                                size="sm"
                                                onClick={() =>
                                                    handleRemoveCastRow(
                                                        castRow.local_key,
                                                    )
                                                }
                                                className="text-[#B83225] hover:bg-[#FFF5F4]"
                                            >
                                                Hapus
                                            </Button>
                                        </div>
                                    </div>
                                );
                            })
                        )}
                    </CardContent>
                </Card>

                {/* Footer Action Bar */}
                <div className="flex flex-wrap items-center justify-between gap-3 rounded-[20px] border border-[#EEF0F2] bg-white px-6 py-4 shadow-[0_4px_16px_rgba(30,40,60,0.04)]">
                    <p className="text-xs text-[#8A8F98]">
                        {isEditing
                            ? 'Perubahan film akan langsung terlihat di katalog lokal.'
                            : 'Simpan sebagai Draft jika data lokal belum lengkap.'}
                    </p>
                    <div className="flex items-center gap-3">
                        <Link
                            href={index.url()}
                            className="inline-flex h-11 items-center justify-center rounded-[12px] bg-[#F3F4F6] px-5 text-sm font-semibold text-[#23262D] hover:bg-[#E8E9EC]"
                        >
                            Batal
                        </Link>
                        <Button
                            type="submit"
                            variant="primary"
                            isLoading={processing}
                        >
                            {isEditing ? 'Simpan Perubahan' : 'Simpan Film'}
                        </Button>
                    </div>
                </div>
            </form>

            <TrailerModal
                open={previewTrailer !== null}
                onClose={() => setPreviewTrailer(null)}
                title={previewTrailer?.title ?? ''}
                youtubeId={previewTrailer?.youtubeId ?? null}
            />
        </AdminShell>
    );
}
