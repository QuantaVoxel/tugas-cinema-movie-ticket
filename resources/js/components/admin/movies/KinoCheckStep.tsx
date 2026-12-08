import { useState, type KeyboardEvent } from 'react';
import {
    Badge,
    Button,
    Input,
    Skeleton,
    TabPanel,
    Tabs,
    type TabItem,
} from '@/components/ui';
import { cn } from '@/lib/utils';
import type { KinoCheckPreview, OmdbSearchItem } from '@/types';
import type {
    ImportSourceTab,
    KinoCheckFeed,
    TrailerPreviewTarget,
} from './types';

export interface KinoCheckStepProps {
    activeImportTab: ImportSourceTab;
    onImportTabChange: (tab: ImportSourceTab) => void;
    // OMDb state & handlers
    omdbQuery: string;
    onOmdbQueryChange: (value: string) => void;
    omdbYear: string;
    onOmdbYearChange: (value: string) => void;
    onOmdbSearch: (page?: number) => void;
    omdbSearchProcessing: boolean;
    omdbHasSearched: boolean;
    omdbItems: OmdbSearchItem[];
    omdbTotalResults: number;
    omdbPage: number;
    omdbError: string | null;
    omdbSuccessNotice: string | null;
    onDismissOmdbSuccess: () => void;
    importingImdbId: string | null;
    quickImportingImdbId: string | null;
    onOmdbSelectAndFill: (item: OmdbSearchItem) => void;
    onOmdbQuickImport: (item: OmdbSearchItem) => void;
    // KinoCheck state & handlers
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

const IMPORT_TABS: readonly TabItem<ImportSourceTab>[] = [
    { value: 'omdb', label: 'Cari Judul (OMDb)' },
    { value: 'kinocheck', label: 'KinoCheck ID & Jelajah' },
];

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

function OmdbResultCard({
    item,
    isImporting,
    isQuickImporting,
    isBusy,
    onSelectAndFill,
    onQuickImport,
}: {
    item: OmdbSearchItem;
    isImporting: boolean;
    isQuickImporting: boolean;
    isBusy: boolean;
    onSelectAndFill: (item: OmdbSearchItem) => void;
    onQuickImport: (item: OmdbSearchItem) => void;
}) {
    const [imgFailed, setImgFailed] = useState(false);
    const hasPoster = Boolean(item.poster_url) && !imgFailed;

    return (
        <div
            className={cn(
                'flex gap-3 rounded-[14px] border p-2.5 transition-colors',
                item.already_imported
                    ? 'border-[var(--status-warning-border)] bg-[var(--bg-elevated)]'
                    : 'border-[var(--border-subtle)] bg-[var(--bg-surface)] hover:border-[var(--border-control)] hover:bg-[var(--bg-elevated)]',
            )}
        >
            <div className="relative aspect-[2/3] w-14 shrink-0 overflow-hidden rounded-[8px] border border-[var(--border-subtle)] bg-[var(--bg-subtle)] sm:w-[60px]">
                {hasPoster ? (
                    <img
                        src={item.poster_url ?? ''}
                        alt={item.title}
                        loading="lazy"
                        onError={() => setImgFailed(true)}
                        className="h-full w-full object-cover"
                    />
                ) : (
                    <div className="flex h-full w-full flex-col items-center justify-center gap-1 px-1 text-center text-[10px] text-[var(--text-muted)]">
                        <svg
                            width="16"
                            height="16"
                            viewBox="0 0 24 24"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="1.6"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            aria-hidden="true"
                        >
                            <rect x="3" y="3" width="18" height="18" rx="2" />
                            <path d="M7 3v18" />
                            <path d="M17 3v18" />
                            <path d="M3 8h4" />
                            <path d="M3 16h4" />
                            <path d="M17 8h4" />
                            <path d="M17 16h4" />
                        </svg>
                        <span className="leading-tight">No Poster</span>
                    </div>
                )}
            </div>

            <div className="flex min-w-0 flex-1 flex-col justify-between gap-2">
                <div className="min-w-0 space-y-1">
                    <div className="flex items-start justify-between gap-1.5">
                        <h4 className="line-clamp-1 font-display text-xs leading-4 font-bold text-[var(--text-primary)]">
                            {item.title}
                        </h4>
                        {item.already_imported && (
                            <Badge variant="warning" className="shrink-0">
                                Sudah Terdaftar
                            </Badge>
                        )}
                    </div>

                    <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] text-[var(--text-muted)]">
                        <span className="tabular-nums">
                            {item.year ? item.year : 'Tahun -'}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span className="font-mono text-[11px] text-[var(--text-secondary)]">
                            {item.imdb_id}
                        </span>
                    </div>

                    {item.already_imported && (
                        <p className="text-[11px] leading-4 font-medium text-[var(--status-warning-text)]">
                            Sudah ada di katalog lokal — Impor Cepat
                            dinonaktifkan.
                        </p>
                    )}
                </div>

                <div className="flex flex-wrap items-center gap-1.5">
                    <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        isLoading={isImporting}
                        disabled={isBusy}
                        onClick={() => onSelectAndFill(item)}
                        className="h-8 flex-1 px-2.5 text-[11px]"
                    >
                        Pilih &amp; Isi Form
                    </Button>
                    <Button
                        type="button"
                        variant={
                            item.already_imported ? 'secondary' : 'primary'
                        }
                        size="sm"
                        isLoading={isQuickImporting}
                        disabled={item.already_imported || isBusy}
                        onClick={() => onQuickImport(item)}
                        className="h-8 flex-1 px-2.5 text-[11px]"
                    >
                        Impor Cepat
                    </Button>
                </div>
            </div>
        </div>
    );
}

export function KinoCheckStep({
    activeImportTab,
    onImportTabChange,
    omdbQuery,
    onOmdbQueryChange,
    omdbYear,
    onOmdbYearChange,
    onOmdbSearch,
    omdbSearchProcessing,
    omdbHasSearched,
    omdbItems,
    omdbTotalResults,
    omdbPage,
    omdbError,
    omdbSuccessNotice,
    onDismissOmdbSuccess,
    importingImdbId,
    quickImportingImdbId,
    onOmdbSelectAndFill,
    onOmdbQuickImport,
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
    const totalOmdbPages = Math.max(1, Math.ceil(omdbTotalResults / 10));

    const handleOmdbKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
        if (event.key === 'Enter') {
            event.preventDefault();
            onOmdbSearch(1);
        }
    };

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
        <div className="space-y-3">
            {/* Header Ringkas: Tab Mode Impor + Aksi Cepat Input Manual */}
            <div className="flex flex-wrap items-center justify-between gap-2.5">
                <Tabs
                    items={IMPORT_TABS}
                    value={activeImportTab}
                    onChange={onImportTabChange}
                    variant="segmented"
                    size="sm"
                    idPrefix="movie-import-source"
                    ariaLabel="Mode impor metadata film"
                />
                <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={onSkipManual}
                    className="h-8 shrink-0 px-3 text-xs"
                >
                    Lewati &amp; Input Manual
                </Button>
            </div>

            {/* Tab 1: Cari Judul (OMDb) */}
            <TabPanel
                active={activeImportTab === 'omdb'}
                id="movie-import-source-panel-omdb"
                labelledBy="movie-import-source-tab-omdb"
                className="space-y-3"
            >
                <div className="rounded-[14px] border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-3">
                    <div className="grid grid-cols-1 gap-2 sm:grid-cols-12 sm:items-end">
                        <div className="sm:col-span-7">
                            <Input
                                label="Cari Judul Film (OMDb)"
                                value={omdbQuery}
                                onChange={(e) =>
                                    onOmdbQueryChange(e.target.value)
                                }
                                onKeyDown={handleOmdbKeyDown}
                                placeholder="Contoh: Avengers, Interstellar, Dune"
                                className="h-9 text-xs"
                            />
                        </div>
                        <div className="sm:col-span-2">
                            <Input
                                label="Tahun (Opsional)"
                                type="number"
                                min={1900}
                                max={2100}
                                value={omdbYear}
                                onChange={(e) =>
                                    onOmdbYearChange(e.target.value)
                                }
                                onKeyDown={handleOmdbKeyDown}
                                placeholder="2019"
                                className="h-9 text-xs"
                            />
                        </div>
                        <div className="sm:col-span-3">
                            <Button
                                type="button"
                                variant="primary"
                                size="sm"
                                isLoading={omdbSearchProcessing}
                                onClick={() => onOmdbSearch(1)}
                                className="h-9 w-full"
                            >
                                Cari Film
                            </Button>
                        </div>
                    </div>
                </div>

                {omdbSuccessNotice && (
                    <div
                        role="status"
                        className="flex items-center justify-between gap-2 rounded-[12px] border border-[var(--status-success-border)] bg-[var(--status-success-bg)] px-3.5 py-2 text-xs font-medium text-[var(--status-success-text)]"
                    >
                        <span>{omdbSuccessNotice}</span>
                        <button
                            type="button"
                            onClick={onDismissOmdbSuccess}
                            aria-label="Tutup notifikasi sukses impor"
                            className="cursor-pointer rounded-[6px] px-1.5 py-0.5 text-[var(--status-success-text)] focus-ring transition-colors hover:bg-[var(--bg-surface)]/40"
                        >
                            ×
                        </button>
                    </div>
                )}

                {omdbError && (
                    <div
                        role="alert"
                        className="flex flex-col justify-between gap-2.5 rounded-[14px] border border-[var(--status-danger-border)] bg-[var(--status-danger-bg)] px-3.5 py-2.5 sm:flex-row sm:items-center"
                    >
                        <div className="min-w-0">
                            <p className="text-xs font-bold text-[var(--status-danger-text)]">
                                Pencarian / Impor OMDb Gagal
                            </p>
                            <p className="mt-0.5 text-[11px] text-[var(--text-secondary)]">
                                {omdbError}
                            </p>
                        </div>
                        <Button
                            type="button"
                            variant="primary"
                            size="sm"
                            onClick={onSkipManual}
                            className="shrink-0"
                        >
                            Lewati &amp; Input Manual
                        </Button>
                    </div>
                )}

                {omdbSearchProcessing ? (
                    <div className="grid grid-cols-1 gap-2.5 md:grid-cols-2">
                        {[1, 2, 3, 4].map((item) => (
                            <div
                                key={item}
                                className="flex gap-3 rounded-[14px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-2.5"
                            >
                                <Skeleton className="aspect-[2/3] w-14 shrink-0 rounded-[8px] sm:w-[60px]" />
                                <div className="flex flex-1 flex-col justify-between gap-2 py-0.5">
                                    <div className="space-y-1.5">
                                        <Skeleton className="h-3.5 w-3/4" />
                                        <Skeleton className="h-3 w-1/2" />
                                    </div>
                                    <div className="flex gap-1.5">
                                        <Skeleton className="h-8 flex-1 rounded-[10px]" />
                                        <Skeleton className="h-8 flex-1 rounded-[10px]" />
                                    </div>
                                </div>
                            </div>
                        ))}
                    </div>
                ) : omdbItems.length === 0 ? (
                    <div className="rounded-[14px] border border-dashed border-[var(--border-control)] bg-[var(--bg-elevated)] px-4 py-6 text-center">
                        <p className="font-display text-xs font-semibold text-[var(--text-primary)]">
                            {omdbHasSearched
                                ? 'Tidak ada hasil film OMDb yang cocok.'
                                : 'Cari judul film untuk auto-fill detail, pemeran, poster, & trailer.'}
                        </p>
                        <p className="mt-1 text-[11px] text-[var(--text-muted)]">
                            {omdbHasSearched ? (
                                <>
                                    Coba kata kunci lain atau{' '}
                                    <button
                                        type="button"
                                        onClick={onSkipManual}
                                        className="cursor-pointer rounded-[4px] font-semibold text-[var(--accent-secondary-ink)] underline focus-ring"
                                    >
                                        Lewati &amp; Input Manual
                                    </button>
                                    .
                                </>
                            ) : (
                                'Ketik minimal 2 karakter judul film lalu tekan Enter atau klik Cari Film.'
                            )}
                        </p>
                    </div>
                ) : (
                    <div className="space-y-2.5">
                        <div className="grid scrollbar-thin max-h-[340px] grid-cols-1 gap-2.5 overflow-y-auto pr-1 sm:max-h-[350px] md:grid-cols-2">
                            {omdbItems.map((item) => {
                                const isImporting =
                                    importingImdbId === item.imdb_id;
                                const isQuickImporting =
                                    quickImportingImdbId === item.imdb_id;
                                const isAnyBusy =
                                    importingImdbId !== null ||
                                    quickImportingImdbId !== null;

                                return (
                                    <OmdbResultCard
                                        key={item.imdb_id}
                                        item={item}
                                        isImporting={isImporting}
                                        isQuickImporting={isQuickImporting}
                                        isBusy={isAnyBusy}
                                        onSelectAndFill={onOmdbSelectAndFill}
                                        onQuickImport={onOmdbQuickImport}
                                    />
                                );
                            })}
                        </div>

                        {omdbTotalResults > 10 && (
                            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--border-subtle)] pt-2">
                                <p className="font-mono text-[11px] text-[var(--text-muted)] tabular-nums">
                                    Halaman {omdbPage} dari {totalOmdbPages} ·{' '}
                                    {omdbTotalResults} hasil
                                </p>
                                <div className="flex items-center gap-1.5">
                                    <Button
                                        type="button"
                                        variant="outline"
                                        size="sm"
                                        disabled={
                                            omdbPage <= 1 ||
                                            omdbSearchProcessing
                                        }
                                        onClick={() =>
                                            onOmdbSearch(omdbPage - 1)
                                        }
                                        className="h-8 px-2.5 text-[11px]"
                                    >
                                        Sebelumnya
                                    </Button>
                                    <Button
                                        type="button"
                                        variant="outline"
                                        size="sm"
                                        disabled={
                                            omdbPage >= totalOmdbPages ||
                                            omdbSearchProcessing
                                        }
                                        onClick={() =>
                                            onOmdbSearch(omdbPage + 1)
                                        }
                                        className="h-8 px-2.5 text-[11px]"
                                    >
                                        Berikutnya
                                    </Button>
                                </div>
                            </div>
                        )}
                    </div>
                )}
            </TabPanel>

            {/* Tab 2: KinoCheck ID & Jelajah (Eksisting tanpa regresi) */}
            <TabPanel
                active={activeImportTab === 'kinocheck'}
                id="movie-import-source-panel-kinocheck"
                labelledBy="movie-import-source-tab-kinocheck"
                className="space-y-3"
            >
                <div className="rounded-[14px] border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-3">
                    <div className="grid grid-cols-1 gap-2 sm:grid-cols-12 sm:items-end">
                        <div className="sm:col-span-9">
                            <Input
                                label="Cari di KinoCheck (KinoCheck / TMDB / IMDb ID)"
                                value={lookupQuery}
                                onChange={(e) =>
                                    onLookupQueryChange(e.target.value)
                                }
                                onKeyDown={handleLookupKeyDown}
                                placeholder="Contoh: ly4, 299534, atau tt4154796"
                                className="h-9 text-xs"
                            />
                        </div>
                        <div className="sm:col-span-3">
                            <Button
                                type="button"
                                variant="accent"
                                size="sm"
                                isLoading={lookupProcessing}
                                onClick={onLookupSubmit}
                                className="h-9 w-full"
                            >
                                Cari di KinoCheck
                            </Button>
                        </div>
                    </div>
                    {detectedTypeLabel && (
                        <p className="mt-2 flex items-center gap-1.5 text-[11px] text-[var(--text-secondary)]">
                            <span>Terdeteksi:</span>
                            <span className="inline-flex items-center rounded-[6px] border border-[var(--status-info-border)] bg-[var(--status-info-bg)] px-2 py-0.5 font-mono text-[10px] font-semibold text-[var(--status-info-text)]">
                                {detectedTypeLabel}
                            </span>
                        </p>
                    )}
                </div>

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

                {lookupResult && (
                    <div className="rounded-[14px] border border-[var(--status-info-border)] bg-[var(--bg-elevated)] p-3 shadow-[var(--shadow-card)]">
                        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                            <div className="flex min-w-0 items-center gap-3">
                                {lookupResult.trailer_thumbnail_url && (
                                    <img
                                        src={lookupResult.trailer_thumbnail_url}
                                        alt={lookupResult.title}
                                        className="h-14 w-24 shrink-0 rounded-[10px] border border-[var(--border-subtle)] object-cover"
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

                <div className="space-y-2.5">
                    <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between">
                        <div className="flex items-center gap-1.5">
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
                                    activeFeed === 'latest' &&
                                    genreFilter === ''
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
                                onClick={() =>
                                    onLoadTrailers('genre', genreFilter)
                                }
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
                            Belum ada daftar film dari KinoCheck. Gunakan
                            pencarian ID di atas atau klik{' '}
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
                        <div className="grid scrollbar-thin max-h-[300px] grid-cols-1 gap-2.5 overflow-y-auto pr-1 sm:max-h-[320px] sm:grid-cols-2 lg:grid-cols-3">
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
            </TabPanel>
        </div>
    );
}
