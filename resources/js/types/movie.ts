export type MovieSource = 'kinocheck' | 'manual';
export type MovieStatus = 'draft' | 'now_playing' | 'coming_soon' | 'archived';

export interface MovieCast {
    id: number;
    movie_id?: number;
    actor_name: string;
    role_name: string | null;
    avatar_url: string | null;
    avatar_path?: string | null;
    sort_order: number;
}

export interface Movie {
    id: number;
    source: MovieSource;
    kinocheck_id: string | null;
    imdb_id: string | null;
    tmdb_id: number | null;
    title: string;
    slug: string;
    release_year: number | null;
    release_date: string | null;
    duration_minutes: number | null;
    synopsis: string | null;
    poster_path: string | null;
    poster_url: string | null;
    trailer_youtube_id: string | null;
    trailer_url: string | null;
    trailer_thumbnail_url: string | null;
    genres: string[];
    status: MovieStatus;
    casts?: MovieCast[];
    created_at?: string;
    updated_at?: string;
}

export interface KinoCheckPreview {
    kinocheck_id: string;
    imdb_id?: string | null;
    tmdb_id?: number | null;
    title: string;
    release_year: number | null;
    release_date: string | null;
    genres: string[];
    trailer_youtube_id: string | null;
    trailer_url: string | null;
    trailer_thumbnail_url: string | null;
    already_imported?: boolean;
}

export interface OmdbSearchItem {
    imdb_id: string;
    title: string;
    year: number | null;
    poster_url: string | null;
    already_imported: boolean;
    existing_movie_id: number | null;
}

export interface SmartMovieImportPayload {
    title: string;
    release_year: number | null;
    release_date: string | null;
    duration_minutes: number | null;
    synopsis: string | null;
    genres: string[];
    imdb_id: string;
    tmdb_id: number | null;
    kinocheck_id: string | null;
    trailer_youtube_id: string | null;
    trailer_url: string | null;
    trailer_thumbnail_url: string | null;
    omdb_poster_url: string | null;
    cast_names: string[];
    source: MovieSource;
    kinocheck_found: boolean;
    kinocheck_notice: string | null;
    already_imported: boolean;
    existing_movie_id: number | null;
}
