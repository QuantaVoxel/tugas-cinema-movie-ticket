import type { KeyboardEvent } from 'react';
import { Badge, Button, Input, Skeleton } from '@/components/ui';
import { cn } from '@/lib/utils';
import type { KinoCheckPreview } from '@/types';
import type { KinoCheckFeed, TrailerPreviewTarget } from './types';

export interface KinoCheckStepProps {
    lookupQuery: string;
    onLookupQueryChange: (value: string) => void;
    onLookupSubmit: () => void;
    lookupProcessing: boolean;
    lookupResult: KinoCheckPreview | null;
    activeFeed: KinoCheckFeed;
    genreFilter: string;
    onGenreFilterChange: (value: string) => void;
    onLoadTrailers: (feed: KinoCheckFeed, genre?: string) => void;
    trailersProcessing: boolean;
    trailerItems: KinoCheckPreview[];
    kinocheckError: string | null;
    kinocheckNotice: string | null;
    selectedKinocheckId: string;
    onSelectLookupResult: (preview: KinoCheckPreview) => void;
    onSelectTrailerCard: (item: KinoCheckPreview) => void;
    onPreviewTrailer: (target: TrailerPreviewTarget) => void;
    onSkipManual: () => void;
}

function detectLookupTypeLabel(rawQuery: string): string | null {
    const trimmed = rawQuery.trim();
    if (trimmed === '') {
        return null;
    }

    if (/^tt\d+$/i.test(trimmed)) {
        return 'IMDb ID';
    }

    if (/^\d+$/.test(trimmed) && Number(trimmed) > 0) {
        return 'TMDB ID';
    }

    return 'KinoCheck ID';
}

export function KinoCheckStep({
    lookupQuery,
    onLookupQueryChange,
    onLookupSubmit,
    lookupProcessing,
    lookupResult,
    activeFeed,
    genreFilter,
    onGenreFilterChange,
    onLoadTrailers,
    trailersProcessing,
    trailerItems,
    kinocheckError,
    kinocheckNotice,
    selectedKinocheckId,
    onSelectLookupResult,
    onSelectTrailerCard,
    onPreviewTrailer,
    onSkipManual,
}: KinoCheckStepProps) {
    const detectedTypeLabel = detectLookupTypeLabel(lookupQuery);

    const handleLookupKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
        if (event.key === 'Enter') {
            event.preventDefault();
            onLookupSubmit();
        }
    };

    const handleGenreKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
        if (event.key === 'Enter') {
            event.preventDefault();
            onLoadTrailers('genre', genreFilter);
        }
    };

    return (
        <div className="space-y-4">
            {/* Bar Pencarian ID + Aksi Cepat Input Manual */}
            <div className="rounded-[16px] border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-3.5 sm:p-4">
                <div className="flex flex-wrap items-center justify-between gap-2.5 pb-3">
                    <div className="min-w-0">
                        <p className="font-display text-xs font-bold text-[var(--text-primary)]">
                            Impor Metadata dari KinoCheck API
                        </p>
                        <p className="mt-0.5 text-[11px] text-[var(--text-muted)]">
                            Tarik judul, tahun rilis, genre, &amp; trailer
                            otomatis, atau lewati untuk input manual penuh.
                        </p>
                    </div>
                    <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={onSkipManual}
                    >
                        Lewati &amp; Input Manual
                    </Button>
                </div>

                <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-12 sm:items-end">
                    <div className="sm:col-span-9">
                        <Input
                            label="Cari di KinoCheck (KinoCheck / TMDB / IMDb ID)"
                            value={lookupQuery}
                            onChange={(e) =>
                                onLookupQueryChange(e.target.value)
                            }
                            onKeyDown={handleLookupKeyDown}
                            placeholder="Contoh: ly4, 299534, atau tt4154796"
                            className="h-10 text-xs"
                        />
                    </div>
                    <div className="sm:col-span-3">
                        <Button
                            type="button"
                            variant="accent"
                            size="sm"
                            isLoading={lookupProcessing}
                            onClick={onLookupSubmit}
                            className="h-10 w-full"
                        >
                            Cari di KinoCheck
                        </Button>
                    </div>
                </div>
                {detectedTypeLabel && (
                    <p className="mt-2.5 flex items-center gap-1.5 text-[11px] text-[var(--text-secondary)]">
                        <span>Terdeteksi:</span>
                        <span className="inline-flex items-center rounded-[6px] border border-[var(--status-info-border)] bg-[var(--status-info-bg)] px-2 py-0.5 font-mono text-[10px] font-semibold text-[var(--status-info-text)]">
                            {detectedTypeLabel}
                        </span>
                    </p>
                )}
            </div>

            {/* Banner Error + Fallback Manual */}
            {kinocheckError && (
                <div
                    role="alert"
                    className="flex flex-col justify-between gap-2.5 rounded-[14px] border border-[var(--status-danger-border)] bg-[var(--status-danger-bg)] px-3.5 py-2.5 sm:flex-row sm:items-center"
                >
                    <div className="min-w-0">
                        <p className="text-xs font-bold text-[var(--status-danger-text)]">
                            KinoCheck API Tidak Tersedia / Tidak Ditemukan
                        </p>
                        <p className="mt-0.5 text-[11px] text-[var(--text-secondary)]">
                            {kinocheckError}
                        </p>
                    </div>
                    <Button
                        type="button"
                        variant="primary"
                        size="sm"
                        onClick={onSkipManual}
                        className="shrink-0"
                    >
                        Lanjut Input Manual
                    </Button>
                </div>
            )}

            {kinocheckNotice && (
                <div
                    role="status"
                    className="rounded-[12px] border border-[var(--status-info-border)] bg-[var(--status-info-bg)] px-3.5 py-2 text-xs font-medium text-[var(--status-info-text)]"
                >
                    {kinocheckNotice}
                </div>
            )}

            {/* Hasil Lookup Spesifik */}
            {lookupResult && (
                <div className="rounded-[16px] border border-[var(--status-info-border)] bg-[var(--bg-elevated)] p-3.5 shadow-[var(--shadow-card)]">
                    <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                        <div className="flex min-w-0 items-center gap-3">
                            {lookupResult.trailer_thumbnail_url && (
                                <img
                                    src={lookupResult.trailer_thumbnail_url}
                                    alt={lookupResult.title}
                                    className="h-16 w-28 shrink-0 rounded-[10px] border border-[var(--border-subtle)] object-cover"
                                />
                            )}
                            <div className="min-w-0 space-y-0.5">
                                <div className="flex flex-wrap items-center gap-1.5">
                                    <h3 className="truncate font-display text-sm font-bold text-[var(--text-primary)]">
                                        {lookupResult.title}
                                    </h3>
                                    {lookupResult.release_year && (
                                        <span className="font-mono text-xs text-[var(--text-muted)] tabular-nums">
                                            ({lookupResult.release_year})
                                        </span>
                                    )}
                                    {lookupResult.already_imported && (
                                        <Badge variant="warning">
                                            Sudah di katalog
                                        </Badge>
                                    )}
                                </div>
                                <p className="truncate text-xs text-[var(--text-secondary)]">
                                    {lookupResult.genres.join(', ') ||
                                        'Genre belum tersedia'}
                                </p>
                                <p className="font-mono text-[11px] text-[var(--text-muted)]">
                                    KinoCheck ID:{' '}
                                    {lookupResult.kinocheck_id || '—'}
                                </p>
                            </div>
                        </div>

                        <div className="flex shrink-0 flex-wrap items-center gap-2">
                            {lookupResult.trailer_youtube_id && (
                                <Button
                                    type="button"
                                    variant="outline"
                                    size="sm"
                                    onClick={() =>
                                        onPreviewTrailer({
                                            title: lookupResult.title,
                                            youtubeId:
                                                lookupResult.trailer_youtube_id,
                                        })
                                    }
                                >
                                    Trailer
                                </Button>
                            )}
                            <Button
                                type="button"
                                variant="primary"
                                size="sm"
                                onClick={() =>
                                    onSelectLookupResult(lookupResult)
                                }
                            >
                                Gunakan &amp; Lanjut
                            </Button>
                        </div>
                    </div>
                </div>
            )}

            {/* Jelajah Cepat Trending / Terbaru / Genre */}
            <div className="space-y-3">
                <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between">
                    <div className="flex items-center gap-1.5">
                        <Button
                            type="button"
                            size="sm"
                            variant={
                                activeFeed === 'trending' && genreFilter === ''
                                    ? 'accent'
                                    : 'secondary'
                            }
                            onClick={() => {
                                onGenreFilterChange('');
                                onLoadTrailers('trending');
                            }}
                            className="h-8 px-3 text-[11px]"
                        >
                            Trending
                        </Button>
                        <Button
                            type="button"
                            size="sm"
                            variant={
                                activeFeed === 'latest' && genreFilter === ''
                                    ? 'accent'
                                    : 'secondary'
                            }
                            onClick={() => {
                                onGenreFilterChange('');
                                onLoadTrailers('latest');
                            }}
                            className="h-8 px-3 text-[11px]"
                        >
                            Terbaru (Movie)
                        </Button>
                    </div>

                    <div className="flex items-center gap-1.5">
                        <input
                            type="text"
                            value={genreFilter}
                            onChange={(e) =>
                                onGenreFilterChange(e.target.value)
                            }
                            onKeyDown={handleGenreKeyDown}
                            placeholder="Filter genre (mis. Action)"
                            aria-label="Filter genre KinoCheck"
                            className="h-8 w-full flex-1 rounded-[10px] border border-[var(--border-control)] bg-[var(--bg-surface)] px-2.5 text-xs text-[var(--text-primary)] focus-ring transition-colors placeholder:text-[var(--text-muted)] hover:border-[var(--border-control-hover)] focus:border-[var(--focus-ring)] sm:w-48 sm:flex-none dark:bg-[var(--bg-elevated)]"
                        />
                        <Button
                            type="button"
                            size="sm"
                            variant="outline"
                            onClick={() => onLoadTrailers('genre', genreFilter)}
                            className="h-8 shrink-0 px-3 text-[11px]"
                        >
                            Filter
                        </Button>
                    </div>
                </div>

                {trailersProcessing ? (
                    <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
                        {[1, 2, 3, 4, 5, 6].map((item) => (
                            <div
                                key={item}
                                className="space-y-2 rounded-[14px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-2.5"
                            >
                                <Skeleton className="aspect-video w-full rounded-[10px]" />
                                <Skeleton className="h-3.5 w-3/4" />
                                <Skeleton className="h-3 w-1/2" />
                            </div>
                        ))}
                    </div>
                ) : trailerItems.length === 0 ? (
                    <div className="rounded-[14px] border border-dashed border-[var(--border-control)] bg-[var(--bg-elevated)] px-4 py-6 text-center text-xs text-[var(--text-muted)]">
                        Belum ada daftar film dari KinoCheck. Gunakan pencarian
                        ID di atas atau klik{' '}
                        <button
                            type="button"
                            onClick={onSkipManual}
                            className="cursor-pointer rounded-[4px] font-semibold text-[var(--accent-secondary-ink)] underline focus-ring"
                        >
                            Lewati &amp; Input Manual
                        </button>
                        .
                    </div>
                ) : (
                    <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
                        {trailerItems.map((item) => {
                            const isSelected =
                                Boolean(selectedKinocheckId) &&
                                item.kinocheck_id === selectedKinocheckId;

                            return (
                                <div
                                    key={`${item.kinocheck_id}-${item.trailer_youtube_id ?? item.title}`}
                                    className={cn(
                                        'flex flex-col justify-between rounded-[14px] border p-2.5 transition-all',
                                        isSelected
                                            ? 'border-[var(--accent-secondary-ink)] bg-[var(--accent-secondary-soft)] ring-2 ring-[var(--accent-secondary-ink)]/25'
                                            : 'border-[var(--border-subtle)] bg-[var(--bg-surface)] hover:border-[var(--border-control)] hover:bg-[var(--bg-elevated)] hover:shadow-[var(--shadow-card)]',
                                    )}
                                >
                                    <div className="space-y-2">
                                        <div className="relative aspect-video w-full overflow-hidden rounded-[10px] border border-[var(--border-subtle)] bg-[var(--bg-subtle)]">
                                            {item.trailer_thumbnail_url ? (
                                                <img
                                                    src={
                                                        item.trailer_thumbnail_url
                                                    }
                                                    alt={item.title}
                                                    className="h-full w-full object-cover"
                                                />
                                            ) : (
                                                <div className="flex h-full w-full items-center justify-center text-[11px] text-[var(--text-muted)]">
                                                    Tanpa Thumbnail
                                                </div>
                                            )}
                                            {item.already_imported && (
                                                <span className="absolute top-1.5 right-1.5 rounded-[6px] border border-[var(--status-info-border)] bg-[var(--bg-elevated)]/95 px-1.5 py-0.5 text-[10px] font-semibold text-[var(--status-info-text)] shadow-[var(--shadow-card)]">
                                                    Sudah di Katalog
                                                </span>
                                            )}
                                        </div>

                                        <div>
                                            <h4 className="line-clamp-1 font-display text-xs font-bold text-[var(--text-primary)]">
                                                {item.title}
                                            </h4>
                                            <p className="mt-0.5 line-clamp-1 text-[11px] text-[var(--text-muted)]">
                                                {item.release_year
                                                    ? `${item.release_year} · `
                                                    : ''}
                                                {item.genres.join(', ') ||
                                                    'Movie'}
                                            </p>
                                        </div>
                                    </div>

                                    <div className="mt-2.5 flex items-center gap-1.5">
                                        {item.trailer_youtube_id && (
                                            <Button
                                                type="button"
                                                variant="outline"
                                                size="sm"
                                                onClick={() =>
                                                    onPreviewTrailer({
                                                        title: item.title,
                                                        youtubeId:
                                                            item.trailer_youtube_id,
                                                    })
                                                }
                                                className="h-8 px-2.5 text-[11px]"
                                            >
                                                Trailer
                                            </Button>
                                        )}
                                        <Button
                                            type="button"
                                            variant={
                                                isSelected
                                                    ? 'accent'
                                                    : 'secondary'
                                            }
                                            size="sm"
                                            className="h-8 flex-1 text-[11px]"
                                            onClick={() =>
                                                onSelectTrailerCard(item)
                                            }
                                        >
                                            {isSelected
                                                ? 'Dipilih · Lanjut'
                                                : 'Pilih & Lanjut'}
                                        </Button>
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                )}
            </div>
        </div>
    );
}
