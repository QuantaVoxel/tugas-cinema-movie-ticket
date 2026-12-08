import type {
    KinoCheckPreview,
    Movie,
    MovieSource,
    MovieStatus,
    OmdbSearchItem,
    SmartMovieImportPayload,
} from '@/types';

export interface SelectOption {
    value: string;
    label: string;
}

export type KinoCheckFeed = 'trending' | 'latest' | 'genre';
export type ImportSourceTab = 'omdb' | 'kinocheck';
export type WizardStepIndex = 0 | 1 | 2;

export interface CastFormRow {
    local_key: string;
    id: number | null;
    actor_name: string;
    role_name: string;
    avatar: File | null;
    existing_avatar_url: string | null;
    remove_avatar: boolean;
    sort_order: number;
}

export interface MovieFormData {
    _method?: 'put';
    source: MovieSource;
    kinocheck_id: string;
    imdb_id: string;
    tmdb_id: string;
    title: string;
    release_year: string;
    release_date: string;
    duration_minutes: string;
    synopsis: string;
    poster: File | null;
    remote_poster_url: string;
    remove_poster: boolean;
    trailer_youtube_id: string;
    trailer_url: string;
    trailer_thumbnail_url: string;
    genres: string[];
    status: MovieStatus;
    casts: CastFormRow[];
}

export interface OmdbSearchApiResponse {
    items: OmdbSearchItem[];
    total_results: number;
    page: number;
}

export interface OmdbImportApiResponse {
    movie: SmartMovieImportPayload;
}

export interface OmdbQuickImportApiResponse {
    message: string;
    kinocheck_found: boolean;
    kinocheck_notice: string | null;
    movie: {
        id: number;
        source: MovieSource;
        kinocheck_id: string | null;
        tmdb_id: number | null;
        imdb_id: string | null;
        title: string;
        slug: string;
        status: MovieStatus;
        poster_path: string | null;
        poster_url: string | null;
        casts_count: number;
    };
}

export interface TrailersApiResponse {
    items: KinoCheckPreview[];
    feed: KinoCheckFeed;
}

export interface LookupApiResponse {
    movie: KinoCheckPreview;
}

export interface TrailerPreviewTarget {
    title: string;
    youtubeId: string | null;
}

export type PosterSourceKind =
    | 'uploaded'
    | 'custom'
    | 'omdb_poster'
    | 'api_thumbnail'
    | 'none';

export interface MovieReadiness {
    hasSynopsis: boolean;
    hasDuration: boolean;
    hasPoster: boolean;
    posterSource: PosterSourceKind;
    hasCast: boolean;
    filledCastCount: number;
    completedCount: number;
    totalChecks: 4;
    canPublishNowPlaying: boolean;
    isFullyComplete: boolean;
}

export const SUGGESTED_GENRES = [
    'Action',
    'Adventure',
    'Animation',
    'Biography',
    'Comedy',
    'Drama',
    'Horror',
    'Sci-Fi',
    'Thriller',
] as const;

export const STEP_2_ERROR_KEYS = [
    'title',
    'duration_minutes',
    'release_year',
    'release_date',
    'synopsis',
    'genres',
    'poster',
    'remote_poster_url',
    'trailer_youtube_id',
    'trailer_url',
    'trailer_thumbnail_url',
    'kinocheck_id',
    'imdb_id',
    'tmdb_id',
    'source',
] as const;

export const EXTERNAL_METADATA_ERROR_KEYS = [
    'trailer_thumbnail_url',
    'trailer_url',
    'kinocheck_id',
    'imdb_id',
    'tmdb_id',
    'remote_poster_url',
] as const;

export function createEmptyCastRow(sortOrder: number): CastFormRow {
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

export function buildInitialCasts(movie: Movie | null): CastFormRow[] {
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
}

export function buildInitialFormData(movie: Movie | null): MovieFormData {
    const isEditing = movie !== null;

    return {
        ...(isEditing ? { _method: 'put' as const } : {}),
        source: movie?.source ?? 'manual',
        kinocheck_id: movie?.kinocheck_id ?? '',
        imdb_id: movie?.imdb_id ?? '',
        tmdb_id: movie?.tmdb_id ? String(movie.tmdb_id) : '',
        title: movie?.title ?? '',
        release_year: movie?.release_year ? String(movie.release_year) : '',
        release_date: movie?.release_date ?? '',
        duration_minutes: movie?.duration_minutes
            ? String(movie.duration_minutes)
            : '',
        synopsis: movie?.synopsis ?? '',
        poster: null,
        remote_poster_url: '',
        remove_poster: false,
        trailer_youtube_id: movie?.trailer_youtube_id ?? '',
        trailer_url: movie?.trailer_url ?? '',
        trailer_thumbnail_url: movie?.trailer_thumbnail_url ?? '',
        genres: movie?.genres ?? [],
        status: movie?.status ?? 'draft',
        casts: buildInitialCasts(movie),
    };
}

export function isValidHttpUrl(value: string): boolean {
    const trimmed = value.trim();
    if (trimmed === '') {
        return false;
    }

    try {
        const parsed = new URL(trimmed);

        return parsed.protocol === 'http:' || parsed.protocol === 'https:';
    } catch {
        return false;
    }
}

export function computeMovieReadiness(
    data: MovieFormData,
    movie: Movie | null,
): MovieReadiness {
    const hasSynopsis = data.synopsis.trim() !== '';
    const hasDuration =
        data.duration_minutes.trim() !== '' &&
        Number(data.duration_minutes) > 0;
    const hasCustomPoster = Boolean(movie?.poster_path) && !data.remove_poster;
    const hasOmdbPoster = isValidHttpUrl(data.remote_poster_url);
    const hasApiThumbnail = isValidHttpUrl(data.trailer_thumbnail_url);
    const posterSource: PosterSourceKind =
        data.poster !== null
            ? 'uploaded'
            : hasCustomPoster
              ? 'custom'
              : hasOmdbPoster
                ? 'omdb_poster'
                : hasApiThumbnail
                  ? 'api_thumbnail'
                  : 'none';
    const hasPoster = posterSource !== 'none';
    const filledCastCount = data.casts.filter(
        (row) => row.actor_name.trim() !== '',
    ).length;
    const hasCast = filledCastCount > 0;

    const completedCount = [
        hasSynopsis,
        hasDuration,
        hasPoster,
        hasCast,
    ].filter(Boolean).length;

    return {
        hasSynopsis,
        hasDuration,
        hasPoster,
        posterSource,
        hasCast,
        filledCastCount,
        completedCount,
        totalChecks: 4,
        canPublishNowPlaying: hasSynopsis && hasDuration && hasPoster,
        isFullyComplete: hasSynopsis && hasDuration && hasPoster && hasCast,
    };
}

export function extractYoutubeId(value: string): string {
    const trimmed = value.trim();
    if (trimmed === '') {
        return '';
    }

    const match = trimmed.match(
        /(?:youtube\.com\/(?:watch\?v=|embed\/|shorts\/)|youtu\.be\/)([A-Za-z0-9_-]{11})/,
    );

    return match?.[1] ?? trimmed;
}

export function parseErrorMessage(rawData: unknown, fallback: string): string {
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

export function getStepErrorSummary(
    errors: Record<string, string | undefined>,
): {
    step1Error?: string;
    step2Error?: string;
    step3Error?: string;
    firstErrorStep: WizardStepIndex | null;
} {
    let step2Error: string | undefined;
    let step3Error: string | undefined;

    for (const [key, message] of Object.entries(errors)) {
        if (!message) {
            continue;
        }

        if (key === 'status' || key === 'casts' || key.startsWith('casts.')) {
            step3Error ??= message;
            continue;
        }

        if (
            (STEP_2_ERROR_KEYS as readonly string[]).includes(key) ||
            key.startsWith('genres.')
        ) {
            step2Error ??= message;
        }
    }

    const firstErrorStep: WizardStepIndex | null = step2Error
        ? 1
        : step3Error
          ? 2
          : null;

    return {
        step1Error: undefined,
        step2Error,
        step3Error,
        firstErrorStep,
    };
}
