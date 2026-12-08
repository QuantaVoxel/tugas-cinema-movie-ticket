import { useEffect, useState, type KeyboardEvent } from 'react';
import { Badge, Button, FileUploader, Input, Textarea } from '@/components/ui';
import { cn } from '@/lib/utils';
import type { Movie } from '@/types';
import {
    EXTERNAL_METADATA_ERROR_KEYS,
    SUGGESTED_GENRES,
    extractYoutubeId,
    isValidHttpUrl,
    type MovieFormData,
    type MovieReadiness,
    type TrailerPreviewTarget,
} from './types';

export interface MovieDetailsStepProps {
    data: MovieFormData;
    movie: Movie | null;
    errors: Record<string, string | undefined>;
    readiness: MovieReadiness;
    onChangeField: <K extends keyof MovieFormData>(
        field: K,
        value: MovieFormData[K],
    ) => void;
    onUpdateData: (updater: (prev: MovieFormData) => MovieFormData) => void;
    onPreviewTrailer: (target: TrailerPreviewTarget) => void;
    onOpenKinoCheckStep: () => void;
}

export function MovieDetailsStep({
    data,
    movie,
    errors,
    readiness,
    onChangeField,
    onUpdateData,
    onPreviewTrailer,
    onOpenKinoCheckStep,
}: MovieDetailsStepProps) {
    const [genreInput, setGenreInput] = useState('');
    const [posterObjectUrl, setPosterObjectUrl] = useState<string | null>(null);
    const [failedPreviewUrl, setFailedPreviewUrl] = useState<string | null>(
        null,
    );

    const hasExternalErrors = EXTERNAL_METADATA_ERROR_KEYS.some((key) =>
        Boolean(errors[key]),
    );
    const [showExternalIds, setShowExternalIds] = useState(hasExternalErrors);

    useEffect(() => {
        if (hasExternalErrors) {
            setShowExternalIds(true);
        }
    }, [hasExternalErrors]);

    useEffect(() => {
        if (!data.poster || !data.poster.type.startsWith('image/')) {
            setPosterObjectUrl(null);
            return;
        }

        const nextUrl = URL.createObjectURL(data.poster);
        setPosterObjectUrl(nextUrl);

        return () => {
            URL.revokeObjectURL(nextUrl);
        };
    }, [data.poster]);

    const customPosterUrl =
        !data.remove_poster && movie?.poster_path ? movie.poster_url : null;
    const omdbPosterUrl = isValidHttpUrl(data.remote_poster_url)
        ? data.remote_poster_url.trim()
        : null;
    const apiThumbnailUrl = isValidHttpUrl(data.trailer_thumbnail_url)
        ? data.trailer_thumbnail_url.trim()
        : null;
    const livePosterUrl =
        posterObjectUrl ?? customPosterUrl ?? omdbPosterUrl ?? apiThumbnailUrl;
    const showLivePosterImage =
        livePosterUrl !== null && livePosterUrl !== failedPreviewUrl;

    const resolvedYoutubeId = extractYoutubeId(data.trailer_youtube_id);

    const handleAddGenre = (rawGenre: string) => {
        const parts = rawGenre
            .split(',')
            .map((part) => part.trim())
            .filter((part) => part !== '');

        if (parts.length === 0) {
            return;
        }

        const merged = Array.from(new Set([...data.genres, ...parts]));
        onChangeField('genres', merged);
        setGenreInput('');
    };

    const handleGenreKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
        if (event.key === 'Enter' || event.key === ',') {
            event.preventDefault();
            handleAddGenre(genreInput);
        }
    };

    const handleRemoveGenre = (genreToRemove: string) => {
        onChangeField(
            'genres',
            data.genres.filter((item) => item !== genreToRemove),
        );
    };

    return (
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
            {/* Kolom Kiri: Detail Utama Film */}
            <div className="space-y-3.5 lg:col-span-8">
                {/* Sumber & Judul */}
                <div className="flex flex-wrap items-center justify-between gap-2 rounded-[12px] border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3.5 py-2.5">
                    <div className="flex flex-wrap items-center gap-2 text-xs">
                        <span className="text-[var(--text-muted)]">
                            Sumber data:
                        </span>
                        <Badge
                            variant={
                                data.source === 'kinocheck' ||
                                data.imdb_id.trim() !== ''
                                    ? 'info'
                                    : 'neutral'
                            }
                        >
                            {data.imdb_id.trim() !== '' &&
                            data.source === 'kinocheck'
                                ? 'OMDb + KinoCheck'
                                : data.imdb_id.trim() !== ''
                                  ? 'OMDb API'
                                  : data.source === 'kinocheck'
                                    ? 'KinoCheck API'
                                    : 'Input Manual'}
                        </Badge>
                        {data.imdb_id.trim() !== '' && (
                            <span className="font-mono text-[11px] text-[var(--text-muted)]">
                                IMDb: {data.imdb_id}
                            </span>
                        )}
                        {data.kinocheck_id.trim() !== '' && (
                            <span className="font-mono text-[11px] text-[var(--text-muted)]">
                                KinoCheck: {data.kinocheck_id}
                            </span>
                        )}
                    </div>
                    <button
                        type="button"
                        onClick={onOpenKinoCheckStep}
                        className="cursor-pointer rounded-[6px] px-1 py-0.5 text-[11px] font-semibold text-[var(--accent-secondary-ink)] focus-ring hover:underline"
                    >
                        {data.source === 'kinocheck' ||
                        data.imdb_id.trim() !== ''
                            ? 'Ganti dari OMDb / KinoCheck'
                            : 'Impor OMDb / KinoCheck'}
                    </button>
                </div>

                <Input
                    label="Judul Film *"
                    value={data.title}
                    onChange={(e) => onChangeField('title', e.target.value)}
                    error={errors.title}
                    placeholder="Contoh: Ford v Ferrari"
                    required
                    className="h-10"
                />

                {/* Durasi, Tahun, Tanggal Rilis dalam 1 baris padat */}
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                    <Input
                        label="Durasi (Menit) *"
                        type="number"
                        min={1}
                        max={600}
                        value={data.duration_minutes}
                        onChange={(e) =>
                            onChangeField('duration_minutes', e.target.value)
                        }
                        error={errors.duration_minutes}
                        hint="Wajib > 0 untuk Now Playing"
                        placeholder="152"
                        className="h-10"
                    />
                    <Input
                        label="Tahun Rilis"
                        type="number"
                        min={1900}
                        max={2100}
                        value={data.release_year}
                        onChange={(e) =>
                            onChangeField('release_year', e.target.value)
                        }
                        error={errors.release_year}
                        placeholder="2026"
                        className="h-10"
                    />
                    <Input
                        label="Tanggal Rilis"
                        type="date"
                        value={data.release_date}
                        onChange={(e) =>
                            onChangeField('release_date', e.target.value)
                        }
                        error={errors.release_date}
                        className="h-10"
                    />
                </div>

                {/* Sinopsis */}
                <div className="space-y-1.5">
                    <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-medium text-[var(--text-primary)]">
                            Sinopsis{' '}
                            <span className="text-[var(--text-muted)]">
                                (Wajib untuk Now Playing)
                            </span>
                        </span>
                        <span
                            className={cn(
                                'font-mono text-[11px] font-medium tabular-nums',
                                readiness.hasSynopsis
                                    ? 'text-[var(--status-success-text)]'
                                    : 'text-[var(--status-warning-text)]',
                            )}
                        >
                            {readiness.hasSynopsis
                                ? `${data.synopsis.trim().length} karakter`
                                : 'Belum diisi'}
                        </span>
                    </div>
                    <Textarea
                        aria-label="Sinopsis"
                        value={data.synopsis}
                        onChange={(e) =>
                            onChangeField('synopsis', e.target.value)
                        }
                        error={errors.synopsis}
                        rows={3}
                        placeholder="Tuliskan ringkasan cerita film untuk layar detail pembeli..."
                        className="min-h-[88px]"
                    />
                </div>

                {/* Genre Ringkas */}
                <div className="space-y-2">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                        <label
                            htmlFor="movie-genre-input"
                            className="text-xs font-medium text-[var(--text-primary)]"
                        >
                            Genre
                        </label>
                        <div className="flex flex-wrap items-center gap-1">
                            {SUGGESTED_GENRES.filter(
                                (item) => !data.genres.includes(item),
                            )
                                .slice(0, 6)
                                .map((genre) => (
                                    <button
                                        key={genre}
                                        type="button"
                                        onClick={() => handleAddGenre(genre)}
                                        className="cursor-pointer rounded-[8px] border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-2 py-0.5 text-[10px] font-medium text-[var(--text-secondary)] focus-ring transition-colors hover:border-[var(--border-control)] hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)]"
                                    >
                                        + {genre}
                                    </button>
                                ))}
                        </div>
                    </div>

                    <div className="flex gap-2">
                        <input
                            id="movie-genre-input"
                            type="text"
                            value={genreInput}
                            onChange={(e) => setGenreInput(e.target.value)}
                            onKeyDown={handleGenreKeyDown}
                            placeholder="Ketik genre lalu Enter (mis. Action, Drama)"
                            aria-label="Tambah genre film"
                            className="h-9 flex-1 rounded-[10px] border border-[var(--border-control)] bg-[var(--bg-surface)] px-3 text-xs text-[var(--text-primary)] focus-ring transition-colors placeholder:text-[var(--text-muted)] hover:border-[var(--border-control-hover)] focus:border-[var(--focus-ring)] dark:bg-[var(--bg-elevated)]"
                        />
                        <Button
                            type="button"
                            variant="secondary"
                            size="sm"
                            onClick={() => handleAddGenre(genreInput)}
                        >
                            Tambah
                        </Button>
                    </div>

                    {data.genres.length > 0 && (
                        <div className="flex flex-wrap gap-1.5">
                            {data.genres.map((genre) => (
                                <span
                                    key={genre}
                                    className="inline-flex items-center gap-1 rounded-[8px] border border-[var(--status-info-border)] bg-[var(--status-info-bg)] px-2.5 py-0.5 text-[11px] font-medium text-[var(--status-info-text)]"
                                >
                                    {genre}
                                    <button
                                        type="button"
                                        onClick={() => handleRemoveGenre(genre)}
                                        aria-label={`Hapus genre ${genre}`}
                                        className="cursor-pointer rounded-full px-1 text-[var(--status-info-text)] focus-ring transition-colors hover:bg-[var(--accent-secondary-soft)]"
                                    >
                                        ×
                                    </button>
                                </span>
                            ))}
                        </div>
                    )}

                    {errors.genres && (
                        <p className="text-xs font-medium text-[var(--status-danger-text)]">
                            {errors.genres}
                        </p>
                    )}
                </div>

                {/* Trailer YouTube & Metadata Eksternal Opsional */}
                <div className="space-y-2.5 rounded-[16px] border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-3.5">
                    <div className="flex flex-col gap-2 sm:flex-row sm:items-end">
                        <Input
                            label="Trailer YouTube (ID atau URL)"
                            value={data.trailer_youtube_id}
                            onChange={(e) =>
                                onChangeField(
                                    'trailer_youtube_id',
                                    e.target.value,
                                )
                            }
                            error={errors.trailer_youtube_id}
                            placeholder="Contoh: zyYgDtY2AMY atau https://youtu.be/..."
                            containerClassName="flex-1"
                            className="h-9 text-xs"
                        />
                        <div className="flex flex-wrap items-center gap-2">
                            {resolvedYoutubeId && (
                                <Button
                                    type="button"
                                    variant="outline"
                                    size="sm"
                                    onClick={() =>
                                        onPreviewTrailer({
                                            title:
                                                data.title || 'Preview Trailer',
                                            youtubeId: resolvedYoutubeId,
                                        })
                                    }
                                >
                                    Putar Trailer
                                </Button>
                            )}
                            <button
                                type="button"
                                onClick={() =>
                                    setShowExternalIds((prev) => !prev)
                                }
                                aria-expanded={showExternalIds}
                                className="h-9 cursor-pointer rounded-[10px] border border-[var(--border-control)] bg-[var(--bg-surface)] px-3 text-[11px] font-medium text-[var(--text-secondary)] focus-ring transition-colors hover:border-[var(--border-control-hover)] hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)]"
                            >
                                {showExternalIds
                                    ? 'Sembunyikan ID'
                                    : 'ID & Thumbnail'}
                            </button>
                        </div>
                    </div>

                    {showExternalIds && (
                        <div className="grid grid-cols-1 gap-2.5 border-t border-[var(--border-subtle)] pt-2.5 sm:grid-cols-12">
                            <div className="sm:col-span-6">
                                <Input
                                    label="URL Thumbnail Trailer (16:9)"
                                    value={data.trailer_thumbnail_url}
                                    onChange={(e) =>
                                        onChangeField(
                                            'trailer_thumbnail_url',
                                            e.target.value,
                                        )
                                    }
                                    error={errors.trailer_thumbnail_url}
                                    placeholder="https://cdn.kinocheck.com/i/..."
                                    className="h-9 text-xs"
                                />
                            </div>
                            <div className="sm:col-span-6">
                                <Input
                                    label="URL Poster OMDb (2:3)"
                                    value={data.remote_poster_url}
                                    onChange={(e) =>
                                        onChangeField(
                                            'remote_poster_url',
                                            e.target.value,
                                        )
                                    }
                                    error={errors.remote_poster_url}
                                    placeholder="https://m.media-amazon.com/..."
                                    className="h-9 text-xs"
                                />
                            </div>
                            <div className="sm:col-span-4">
                                <Input
                                    label="IMDb ID"
                                    value={data.imdb_id}
                                    onChange={(e) =>
                                        onChangeField('imdb_id', e.target.value)
                                    }
                                    error={errors.imdb_id}
                                    placeholder="Contoh: tt4154796"
                                    className="h-9 text-xs"
                                />
                            </div>
                            <div className="sm:col-span-4">
                                <Input
                                    label="TMDB ID"
                                    type="number"
                                    min={1}
                                    value={data.tmdb_id}
                                    onChange={(e) =>
                                        onChangeField('tmdb_id', e.target.value)
                                    }
                                    error={errors.tmdb_id}
                                    placeholder="Contoh: 299534"
                                    className="h-9 text-xs"
                                />
                            </div>
                            <div className="sm:col-span-4">
                                <Input
                                    label="KinoCheck ID"
                                    value={data.kinocheck_id}
                                    onChange={(e) =>
                                        onChangeField(
                                            'kinocheck_id',
                                            e.target.value,
                                        )
                                    }
                                    error={errors.kinocheck_id}
                                    placeholder="Contoh: ly4"
                                    className="h-9 text-xs"
                                />
                            </div>
                        </div>
                    )}
                </div>
            </div>

            {/* Kolom Kanan: Live Preview Poster & Indikator Wajib */}
            <div className="space-y-3 lg:col-span-4">
                <div className="rounded-[16px] border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-3.5">
                    <div className="mb-2.5 flex items-center justify-between gap-2">
                        <div>
                            <p className="font-display text-xs font-bold text-[var(--text-primary)]">
                                Poster Film (2:3)
                            </p>
                            <p className="text-[11px] text-[var(--text-muted)]">
                                JPEG/PNG/WebP · maks. 2 MB
                            </p>
                        </div>
                        <Badge
                            variant={
                                readiness.posterSource === 'omdb_poster' ||
                                readiness.posterSource === 'api_thumbnail'
                                    ? 'info'
                                    : readiness.hasPoster
                                      ? 'success'
                                      : 'warning'
                            }
                        >
                            {readiness.posterSource === 'omdb_poster'
                                ? 'Poster OMDb'
                                : readiness.posterSource === 'api_thumbnail'
                                  ? 'Thumbnail API'
                                  : readiness.hasPoster
                                    ? 'Tersedia'
                                    : 'Wajib Tayang'}
                        </Badge>
                    </div>

                    {/* Live Poster Preview Frame */}
                    <div className="mb-3 flex items-center gap-3 rounded-[14px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-2.5">
                        <div className="relative h-28 w-[76px] shrink-0 overflow-hidden rounded-[10px] border border-[var(--border-subtle)] bg-[var(--bg-subtle)]">
                            {showLivePosterImage ? (
                                <img
                                    src={livePosterUrl}
                                    alt={
                                        data.title
                                            ? `Pratinjau poster ${data.title}`
                                            : 'Pratinjau poster film'
                                    }
                                    onError={() =>
                                        setFailedPreviewUrl(livePosterUrl)
                                    }
                                    className="h-full w-full object-cover"
                                />
                            ) : (
                                <div className="flex h-full w-full flex-col items-center justify-center px-1 text-center text-[10px] text-[var(--text-muted)]">
                                    <span>Rasio</span>
                                    <span className="font-mono font-semibold">
                                        2 : 3
                                    </span>
                                </div>
                            )}
                        </div>
                        <div className="min-w-0 flex-1 space-y-1">
                            <p className="line-clamp-2 font-display text-xs font-bold text-[var(--text-primary)]">
                                {data.title.trim() || 'Judul Film Baru'}
                            </p>
                            <p className="text-[11px] text-[var(--text-secondary)]">
                                {data.duration_minutes
                                    ? `${data.duration_minutes} menit`
                                    : 'Durasi belum diisi'}
                                {data.release_year
                                    ? ` · ${data.release_year}`
                                    : ''}
                            </p>
                            <div className="flex flex-wrap gap-1 pt-0.5">
                                {data.genres.slice(0, 2).map((genre) => (
                                    <span
                                        key={genre}
                                        className="rounded-[6px] bg-[var(--bg-subtle)] px-1.5 py-0.5 text-[10px] text-[var(--text-secondary)]"
                                    >
                                        {genre}
                                    </span>
                                ))}
                            </div>
                        </div>
                    </div>

                    {readiness.posterSource === 'omdb_poster' && (
                        <div className="mb-3 space-y-2 rounded-[10px] border border-[var(--status-info-border)] bg-[var(--status-info-bg)] px-2.5 py-2 text-[11px] leading-4 text-[var(--status-info-text)]">
                            <p className="font-semibold">
                                Poster OMDb (akan diunduh otomatis saat
                                disimpan)
                            </p>
                            <div className="flex flex-wrap items-center justify-between gap-2">
                                <span className="text-[var(--text-secondary)]">
                                    Unggah berkas di bawah untuk mengganti.
                                </span>
                                <button
                                    type="button"
                                    onClick={() =>
                                        onChangeField('remote_poster_url', '')
                                    }
                                    className="cursor-pointer rounded-[6px] font-semibold text-[var(--status-danger-text)] focus-ring hover:underline"
                                >
                                    Hapus Poster OMDb
                                </button>
                            </div>
                        </div>
                    )}

                    {readiness.posterSource === 'api_thumbnail' && (
                        <div className="mb-3 rounded-[10px] border border-[var(--status-info-border)] bg-[var(--status-info-bg)] px-2.5 py-2 text-[11px] leading-4 text-[var(--status-info-text)]">
                            Menggunakan Thumbnail API — opsional unggah poster
                            kustom untuk mengganti.
                        </div>
                    )}

                    <FileUploader
                        accept="image/jpeg,image/png,image/webp"
                        maxSizeMb={2}
                        value={data.poster}
                        existingPreviewUrl={customPosterUrl}
                        onChange={(file) => {
                            onUpdateData((prev) => ({
                                ...prev,
                                poster: file,
                                remove_poster: false,
                            }));
                        }}
                        error={errors.poster ?? errors.remote_poster_url}
                    />

                    {movie?.poster_path &&
                        !data.poster &&
                        !data.remove_poster && (
                            <Button
                                type="button"
                                variant="ghost"
                                size="sm"
                                onClick={() =>
                                    onChangeField('remove_poster', true)
                                }
                                className="mt-2 w-full text-[var(--status-danger-text)] hover:bg-[var(--status-danger-bg)] hover:text-[var(--status-danger-text)]"
                            >
                                Hapus Poster Kustom Saat Ini
                            </Button>
                        )}

                    {data.remove_poster && (
                        <div className="mt-2 flex items-center justify-between gap-2 rounded-[10px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-2 text-[11px] text-[var(--text-secondary)]">
                            <span>
                                Poster kustom akan dihapus saat disimpan.
                            </span>
                            <button
                                type="button"
                                onClick={() =>
                                    onChangeField('remove_poster', false)
                                }
                                className="cursor-pointer rounded-[4px] font-semibold text-[var(--accent-secondary-ink)] focus-ring hover:underline"
                            >
                                Batalkan
                            </button>
                        </div>
                    )}
                </div>

                {/* Status Atribut Wajib Langkah 2 */}
                <div className="rounded-[14px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-3">
                    <p className="font-display text-[11px] font-bold text-[var(--text-primary)]">
                        Atribut Wajib Now Playing (Langkah 2)
                    </p>
                    <div className="mt-2 grid grid-cols-3 gap-1.5 text-[11px]">
                        <div
                            className={cn(
                                'rounded-[8px] border px-2 py-1.5 text-center font-medium',
                                readiness.hasSynopsis
                                    ? 'border-[var(--status-success-border)] bg-[var(--status-success-bg)] text-[var(--status-success-text)]'
                                    : 'border-[var(--status-warning-border)] bg-[var(--status-warning-bg)] text-[var(--status-warning-text)]',
                            )}
                        >
                            Sinopsis {readiness.hasSynopsis ? '✓' : '·'}
                        </div>
                        <div
                            className={cn(
                                'rounded-[8px] border px-2 py-1.5 text-center font-medium',
                                readiness.hasDuration
                                    ? 'border-[var(--status-success-border)] bg-[var(--status-success-bg)] text-[var(--status-success-text)]'
                                    : 'border-[var(--status-warning-border)] bg-[var(--status-warning-bg)] text-[var(--status-warning-text)]',
                            )}
                        >
                            Durasi {readiness.hasDuration ? '✓' : '·'}
                        </div>
                        <div
                            className={cn(
                                'rounded-[8px] border px-2 py-1.5 text-center font-medium',
                                readiness.hasPoster
                                    ? 'border-[var(--status-success-border)] bg-[var(--status-success-bg)] text-[var(--status-success-text)]'
                                    : 'border-[var(--status-warning-border)] bg-[var(--status-warning-bg)] text-[var(--status-warning-text)]',
                            )}
                        >
                            Poster {readiness.hasPoster ? '✓' : '·'}
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}
