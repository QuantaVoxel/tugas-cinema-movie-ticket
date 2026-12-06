import type { KeyboardEvent } from 'react';
import { Badge, Button, Input, Select, Skeleton } from '@/components/ui';
import type { KinoCheckPreview } from '@/types';
import type { KinoCheckFeed, LookupBy, TrailerPreviewTarget } from './types';

export interface KinoCheckStepProps {
    lookupBy: LookupBy;
    onLookupByChange: (value: LookupBy) => void;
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

export function KinoCheckStep({
    lookupBy,
    onLookupByChange,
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
            <div className="rounded-[16px] border border-[#EEF0F2] bg-[#F8F8F9] p-3.5">
                <div className="flex flex-wrap items-center justify-between gap-2 pb-3">
                    <div>
                        <p className="text-xs font-bold text-[#23262D]">
                            Impor Metadata dari KinoCheck API
                        </p>
                        <p className="text-[11px] text-[#8A8F98]">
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
                    <div className="sm:col-span-3">
                        <Select
                            label="Cari Berdasarkan"
                            value={lookupBy}
                            onChange={(e) =>
                                onLookupByChange(e.target.value as LookupBy)
                            }
                            className="h-10 text-xs"
                        >
                            <option value="tmdb_id">TMDB ID</option>
                            <option value="imdb_id">IMDb ID</option>
                            <option value="id">KinoCheck ID</option>
                        </Select>
                    </div>
                    <div className="sm:col-span-6">
                        <Input
                            label="ID Film"
                            value={lookupQuery}
                            onChange={(e) =>
                                onLookupQueryChange(e.target.value)
                            }
                            onKeyDown={handleLookupKeyDown}
                            placeholder={
                                lookupBy === 'tmdb_id'
                                    ? 'Contoh: 359724'
                                    : lookupBy === 'imdb_id'
                                      ? 'Contoh: tt1950186'
                                      : 'Contoh: afx'
                            }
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
            </div>

            {/* Banner Error + Fallback Manual */}
            {kinocheckError && (
                <div
                    role="alert"
                    className="flex flex-col justify-between gap-2.5 rounded-[14px] border border-[#E8402F]/25 bg-[#FFF5F4] px-3.5 py-2.5 sm:flex-row sm:items-center"
                >
                    <div className="min-w-0">
                        <p className="text-xs font-bold text-[#B83225]">
                            KinoCheck API Tidak Tersedia / Tidak Ditemukan
                        </p>
                        <p className="text-[11px] text-[#6B7078]">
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
                    className="rounded-[12px] border border-[#6DBFE6]/40 bg-[#6DBFE6]/10 px-3.5 py-2 text-xs font-medium text-[#1D7FA8]"
                >
                    {kinocheckNotice}
                </div>
            )}

            {/* Hasil Lookup Spesifik */}
            {lookupResult && (
                <div className="rounded-[16px] border border-[#6DBFE6]/50 bg-[#F8FBFE] p-3.5">
                    <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                        <div className="flex min-w-0 items-center gap-3">
                            {lookupResult.trailer_thumbnail_url && (
                                <img
                                    src={lookupResult.trailer_thumbnail_url}
                                    alt={lookupResult.title}
                                    className="h-16 w-28 shrink-0 rounded-[10px] object-cover"
                                />
                            )}
                            <div className="min-w-0 space-y-0.5">
                                <div className="flex flex-wrap items-center gap-1.5">
                                    <h3 className="truncate text-sm font-bold text-[#23262D]">
                                        {lookupResult.title}
                                    </h3>
                                    {lookupResult.release_year && (
                                        <span className="text-xs text-[#8A8F98]">
                                            ({lookupResult.release_year})
                                        </span>
                                    )}
                                    {lookupResult.already_imported && (
                                        <Badge variant="warning">
                                            Sudah di katalog
                                        </Badge>
                                    )}
                                </div>
                                <p className="truncate text-xs text-[#6B7078]">
                                    {lookupResult.genres.join(', ') ||
                                        'Genre belum tersedia'}
                                </p>
                                <p className="text-[11px] text-[#8A8F98]">
                                    KinoCheck:{' '}
                                    {lookupResult.kinocheck_id || '—'} · TMDB:{' '}
                                    {lookupResult.tmdb_id ?? '—'} · IMDb:{' '}
                                    {lookupResult.imdb_id ?? '—'}
                                </p>
                            </div>
                        </div>

                        <div className="flex shrink-0 items-center gap-2">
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
                <div className="flex flex-wrap items-center justify-between gap-2">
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
                            className="h-8 w-44 rounded-[10px] border border-[#E6E8EB] bg-white px-2.5 text-xs text-[#23262D] placeholder:text-[#8A8F98] focus:border-[#6DBFE6] focus:outline-none"
                        />
                        <Button
                            type="button"
                            size="sm"
                            variant="outline"
                            onClick={() => onLoadTrailers('genre', genreFilter)}
                            className="h-8 px-2.5 text-[11px]"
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
                                className="space-y-2 rounded-[14px] border border-[#EEF0F2] p-2.5"
                            >
                                <Skeleton className="aspect-video w-full rounded-[10px]" />
                                <Skeleton className="h-3.5 w-3/4" />
                                <Skeleton className="h-3 w-1/2" />
                            </div>
                        ))}
                    </div>
                ) : trailerItems.length === 0 ? (
                    <div className="rounded-[14px] border border-dashed border-[#D5D8DD] bg-[#F8F8F9] px-4 py-6 text-center text-xs text-[#8A8F98]">
                        Belum ada daftar film dari KinoCheck. Gunakan pencarian
                        ID di atas atau klik{' '}
                        <button
                            type="button"
                            onClick={onSkipManual}
                            className="cursor-pointer font-semibold text-[#1D7FA8] underline"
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
                                    className={`flex flex-col justify-between rounded-[14px] border p-2.5 transition-all ${
                                        isSelected
                                            ? 'border-[#6DBFE6] bg-[#F8FBFE] ring-2 ring-[#6DBFE6]/25'
                                            : 'border-[#EEF0F2] bg-white hover:border-[#D5D8DD] hover:shadow-[0_6px_18px_rgba(30,40,60,0.06)]'
                                    }`}
                                >
                                    <div className="space-y-2">
                                        <div className="relative aspect-video w-full overflow-hidden rounded-[10px] bg-[#F3F4F6]">
                                            {item.trailer_thumbnail_url ? (
                                                <img
                                                    src={
                                                        item.trailer_thumbnail_url
                                                    }
                                                    alt={item.title}
                                                    className="h-full w-full object-cover"
                                                />
                                            ) : (
                                                <div className="flex h-full w-full items-center justify-center text-[11px] text-[#8A8F98]">
                                                    Tanpa Thumbnail
                                                </div>
                                            )}
                                            {item.already_imported && (
                                                <span className="absolute top-1.5 right-1.5 rounded-[6px] bg-white/95 px-1.5 py-0.5 text-[10px] font-semibold text-[#1D7FA8] shadow-sm">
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
