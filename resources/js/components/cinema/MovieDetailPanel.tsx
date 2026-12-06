import type { ReactNode } from 'react';
import { formatCurrency } from '@/lib/format';
import { cn } from '@/lib/utils';
import type {
    ActiveShowtime,
    BookingHomeActiveMovie,
    BookingHomeCast,
    CurrencyConfig,
    SeatItem,
} from '@/types';

export interface SectionTitleProps {
    lead: string;
    rest: string;
    onMoreClick?: () => void;
    moreLabel?: string;
    rightSlot?: ReactNode;
    className?: string;
}

export function SectionTitle({
    lead,
    rest,
    onMoreClick,
    moreLabel,
    rightSlot,
    className,
}: SectionTitleProps) {
    return (
        <div
            className={cn('flex items-center justify-between gap-2', className)}
        >
            <h3 className="text-[12px] leading-[16px] text-[#23262D]">
                <span className="font-semibold">{lead}</span>{' '}
                <span className="font-normal">{rest}</span>
            </h3>
            {rightSlot ?? (
                <button
                    type="button"
                    onClick={onMoreClick}
                    aria-label={moreLabel ?? `${lead} ${rest}`}
                    className="inline-flex h-6 w-7 cursor-pointer items-center justify-center rounded-[8px] text-[#A9ADB5] transition-colors hover:bg-[#F3F4F6] hover:text-[#6B7078]"
                >
                    <svg
                        width="14"
                        height="4"
                        viewBox="0 0 16 4"
                        fill="currentColor"
                        aria-hidden="true"
                    >
                        <circle cx="2" cy="2" r="1.5" />
                        <circle cx="8" cy="2" r="1.5" />
                        <circle cx="14" cy="2" r="1.5" />
                    </svg>
                </button>
            )}
        </div>
    );
}

export interface DurationBadgeProps {
    minutes: number;
    className?: string;
}

export function DurationBadge({ minutes, className }: DurationBadgeProps) {
    return (
        <span
            className={cn(
                'inline-flex items-center gap-1.5 rounded-[8px] bg-white px-2.5 py-1 text-[10px] leading-none font-medium text-[#23262D] shadow-[0_4px_12px_rgba(30,40,60,0.10)]',
                className,
            )}
        >
            <svg
                width="11"
                height="11"
                viewBox="0 0 24 24"
                fill="none"
                stroke="#E8402F"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
            >
                <circle cx="12" cy="13" r="8" />
                <path d="M12 9v4l2.5 1.5" />
                <path d="M9 2h6" />
            </svg>
            <span>{minutes} min</span>
        </span>
    );
}

export interface MovieHeroProps {
    title: string;
    posterUrl: string | null;
    durationMinutes: number | null;
    className?: string;
}

export function MovieHero({
    title,
    posterUrl,
    durationMinutes,
    className,
}: MovieHeroProps) {
    return (
        <div
            className={cn(
                'relative h-[240px] w-full shrink-0 overflow-hidden bg-[#F3F4F6] lg:h-[215px]',
                className,
            )}
        >
            {posterUrl ? (
                <img
                    src={posterUrl}
                    alt={`Poster film ${title}`}
                    className="h-full w-full object-cover object-top"
                />
            ) : (
                <div className="flex h-full w-full items-center justify-center bg-[#EDEEF0] px-6 text-center text-xs font-medium text-[#8A8F98]">
                    {title}
                </div>
            )}

            <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-x-0 bottom-0 h-28 bg-[linear-gradient(to_bottom,transparent_0%,rgba(255,255,255,0.72)_58%,#FFFFFF_96%)]"
            />

            {typeof durationMinutes === 'number' && durationMinutes > 0 && (
                <div className="absolute bottom-3 left-7 z-10">
                    <DurationBadge minutes={durationMinutes} />
                </div>
            )}
        </div>
    );
}

export interface CastCardProps {
    cast: BookingHomeCast;
    className?: string;
}

export function CastCard({ cast, className }: CastCardProps) {
    const initials = cast.actor_name
        .split(' ')
        .filter(Boolean)
        .slice(0, 2)
        .map((part) => part[0]?.toUpperCase() ?? '')
        .join('');

    return (
        <div
            className={cn(
                'flex w-[56px] shrink-0 flex-col items-center gap-2 rounded-[12px] bg-[#F3F4F6] px-1.5 py-2.5 text-center',
                className,
            )}
            title={
                cast.role_name
                    ? `${cast.actor_name} (${cast.role_name})`
                    : cast.actor_name
            }
        >
            <div className="flex h-9 w-9 shrink-0 items-center justify-center overflow-hidden rounded-full bg-[#E8E9EC] text-[10px] font-bold text-[#23262D]">
                {cast.avatar_url ? (
                    <img
                        src={cast.avatar_url}
                        alt={cast.actor_name}
                        className="h-full w-full object-cover"
                    />
                ) : (
                    initials
                )}
            </div>
            <p className="line-clamp-2 text-[8.5px] leading-[11px] font-bold text-[#23262D]">
                {cast.actor_name}
            </p>
        </div>
    );
}

export interface CastListProps {
    casts: BookingHomeCast[];
    className?: string;
}

export function CastList({ casts, className }: CastListProps) {
    return (
        <section aria-label="Pemeran film" className={className}>
            <SectionTitle
                lead="Full"
                rest="Cast"
                moreLabel="Daftar lengkap pemeran"
                className="mb-2.5"
            />

            {casts.length === 0 ? (
                <p className="rounded-[12px] bg-[#F8F8F9] px-3 py-4 text-center text-[11px] text-[#8A8F98]">
                    Data pemeran belum tersedia.
                </p>
            ) : (
                <div className="-mr-7 scrollbar-subtle flex gap-2.5 overflow-x-auto pr-7 pb-1">
                    {casts.map((cast) => (
                        <CastCard key={cast.id} cast={cast} />
                    ))}
                </div>
            )}
        </section>
    );
}

export interface CheckoutBarProps {
    shortDate: string;
    selectedSeats: SeatItem[];
    currency?: CurrencyConfig;
    onCheckout?: () => void;
    disabled?: boolean;
    isProcessing?: boolean;
    className?: string;
}

export function CheckoutBar({
    shortDate,
    selectedSeats,
    currency,
    onCheckout,
    disabled = false,
    isProcessing = false,
    className,
}: CheckoutBarProps) {
    const hasSeats = selectedSeats.length > 0;
    const totalPrice = selectedSeats.reduce((sum, seat) => sum + seat.price, 0);

    const seatLabel = hasSeats
        ? selectedSeats.length <= 2
            ? selectedSeats.map((s) => s.id).join(', ')
            : `${selectedSeats[0]?.id} +${selectedSeats.length - 1}`
        : 'Pilih kursi';

    const leftText = shortDate ? `${shortDate} / ${seatLabel}` : seatLabel;
    const rightText = hasSeats
        ? formatCurrency(totalPrice, currency)
        : formatCurrency(0, currency);

    return (
        <section aria-label="Ringkasan checkout" className={className}>
            <SectionTitle
                lead="Total"
                rest="Checkout"
                moreLabel="Detail rincian checkout"
                className="mb-2.5"
            />

            <button
                type="button"
                disabled={disabled || !hasSeats || isProcessing}
                onClick={onCheckout}
                className="flex min-h-[42px] w-full cursor-pointer items-center justify-between gap-3 rounded-[14px] bg-[#E8402F] px-4 py-2.5 text-white shadow-[0_8px_20px_rgba(232,64,47,0.35)] transition-all duration-150 ease-out hover:-translate-y-px hover:bg-[#DC3626] hover:shadow-[0_10px_24px_rgba(232,64,47,0.42)] focus-visible:ring-2 focus-visible:ring-[#6DBFE6] focus-visible:ring-offset-2 focus-visible:outline-none active:translate-y-0 disabled:translate-y-0 disabled:cursor-not-allowed disabled:opacity-50 disabled:shadow-none"
            >
                <span className="truncate text-[12px] leading-[16px] font-medium">
                    {isProcessing ? 'Memproses...' : leftText}
                </span>
                <span className="shrink-0 text-[14px] leading-[18px] font-bold">
                    {rightText}
                </span>
            </button>
        </section>
    );
}

export interface MovieDetailPanelProps {
    movie: BookingHomeActiveMovie | null;
    activeShowtime: ActiveShowtime | null;
    selectedSeats: SeatItem[];
    currency?: CurrencyConfig;
    onPlayTrailer?: () => void;
    onCheckout?: () => void;
    isProcessing?: boolean;
    className?: string;
}

export function MovieDetailPanel({
    movie,
    activeShowtime,
    selectedSeats,
    currency,
    onPlayTrailer,
    onCheckout,
    isProcessing = false,
    className,
}: MovieDetailPanelProps) {
    if (!movie) {
        return (
            <div
                className={cn(
                    'flex h-full min-h-[360px] flex-col items-center justify-center p-7 text-center',
                    className,
                )}
            >
                <p className="text-sm font-bold text-[#23262D]">
                    Belum Ada Film Dipilih
                </p>
                <p className="mt-1.5 text-xs leading-relaxed text-[#8A8F98]">
                    Pilih film dan jadwal tayang yang tersedia untuk melihat
                    sinopsis serta melakukan checkout kursi.
                </p>
            </div>
        );
    }

    const canPlayTrailer = Boolean(movie.trailer_youtube_id);

    return (
        <div className={cn('flex h-full flex-col bg-white', className)}>
            <MovieHero
                title={movie.title}
                posterUrl={movie.poster_url}
                durationMinutes={movie.duration_minutes}
            />

            <div className="flex flex-1 flex-col justify-between gap-3.5 px-6 pt-1 pb-5 lg:gap-3">
                <div className="space-y-3">
                    {/* Title + Play Button */}
                    <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                            <h2 className="text-[20px] leading-[26px] font-bold text-[#23262D]">
                                {movie.title}
                            </h2>
                            {movie.genres.length > 0 && (
                                <p className="mt-0.5 text-[11px] leading-[16px] text-[#8A8F98]">
                                    {movie.genres.join(', ')}
                                </p>
                            )}
                        </div>

                        <button
                            type="button"
                            disabled={!canPlayTrailer}
                            onClick={onPlayTrailer}
                            aria-label={`Putar trailer ${movie.title}`}
                            title={
                                canPlayTrailer
                                    ? 'Putar trailer'
                                    : 'Trailer belum tersedia'
                            }
                            className="inline-flex h-[34px] w-[34px] shrink-0 cursor-pointer items-center justify-center rounded-[10px] bg-[#E8402F] text-white shadow-[0_8px_20px_rgba(232,64,47,0.35)] transition-all duration-150 ease-out hover:-translate-y-px hover:bg-[#DC3626] active:translate-y-0 disabled:translate-y-0 disabled:cursor-not-allowed disabled:bg-[#E8E9EC] disabled:text-[#8A8F98] disabled:shadow-none"
                        >
                            <svg
                                width="12"
                                height="12"
                                viewBox="0 0 16 16"
                                fill="currentColor"
                                aria-hidden="true"
                                className="ml-0.5"
                            >
                                <path d="M4.2 2.8a.75.75 0 0 1 1.13-.65l8.2 4.95a.75.75 0 0 1 0 1.28l-8.2 4.95A.75.75 0 0 1 4.2 12.7V2.8Z" />
                            </svg>
                        </button>
                    </div>

                    {/* Synopsis (4 lines) */}
                    <p className="line-clamp-4 text-[12px] leading-[19px] font-normal text-[#6B7078]">
                        {movie.synopsis}
                    </p>

                    {/* Full Cast */}
                    <CastList casts={movie.casts} />
                </div>

                {/* Total Checkout */}
                <CheckoutBar
                    shortDate={activeShowtime?.short_date ?? ''}
                    selectedSeats={selectedSeats}
                    currency={currency}
                    onCheckout={onCheckout}
                    disabled={!activeShowtime}
                    isProcessing={isProcessing}
                />
            </div>
        </div>
    );
}
