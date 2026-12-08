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
            <h3 className="font-display text-[13px] leading-[18px] text-[var(--text-primary)]">
                <span className="font-semibold">{lead}</span>{' '}
                <span className="font-normal text-[var(--text-secondary)]">
                    {rest}
                </span>
            </h3>
            {rightSlot ??
                (onMoreClick ? (
                    <button
                        type="button"
                        onClick={onMoreClick}
                        aria-label={moreLabel ?? `${lead} ${rest}`}
                        className="inline-flex h-6 w-7 cursor-pointer items-center justify-center rounded-[8px] text-[var(--text-muted)] focus-ring transition-colors hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)]"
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
                ) : null)}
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
                'inline-flex items-center gap-1.5 rounded-[8px] border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2.5 py-1 font-mono text-[10px] leading-none font-semibold text-[var(--text-primary)] tabular-nums shadow-[var(--shadow-card)]',
                className,
            )}
        >
            <svg
                width="11"
                height="11"
                viewBox="0 0 24 24"
                fill="none"
                stroke="var(--accent-primary-ink)"
                strokeWidth="2.1"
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
                'relative h-[240px] w-full shrink-0 overflow-hidden bg-[var(--bg-subtle)] lg:h-[215px]',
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
                <div className="flex h-full w-full items-center justify-center bg-[var(--bg-elevated)] px-6 text-center text-xs font-medium text-[var(--text-muted)]">
                    {title}
                </div>
            )}

            <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-x-0 bottom-0 h-28 bg-[linear-gradient(to_bottom,transparent_0%,var(--bg-surface)_96%)]"
            />

            {typeof durationMinutes === 'number' && durationMinutes > 0 && (
                <div className="absolute bottom-3 left-6 z-10">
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
                'flex w-[68px] shrink-0 flex-col items-center gap-2 rounded-[12px] border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2 py-2.5 text-center',
                className,
            )}
            title={
                cast.role_name
                    ? `${cast.actor_name} (${cast.role_name})`
                    : cast.actor_name
            }
        >
            <div className="flex h-9 w-9 shrink-0 items-center justify-center overflow-hidden rounded-full bg-[var(--bg-subtle)] text-[10px] font-bold text-[var(--text-primary)]">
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
            <p className="line-clamp-2 text-[10px] leading-[13px] font-semibold text-[var(--text-primary)]">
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
            <SectionTitle lead="Pemeran" rest="Film" className="mb-2.5" />

            {casts.length === 0 ? (
                <p className="rounded-[12px] border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-4 text-center text-xs text-[var(--text-muted)]">
                    Data pemeran belum tersedia.
                </p>
            ) : (
                <div className="-mr-6 scrollbar-subtle flex gap-2.5 overflow-x-auto pr-6 pb-1">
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
    readOnly?: boolean;
    isProcessing?: boolean;
    className?: string;
}

export function CheckoutBar({
    shortDate,
    selectedSeats,
    currency,
    onCheckout,
    disabled = false,
    readOnly = false,
    isProcessing = false,
    className,
}: CheckoutBarProps) {
    const hasSeats = !readOnly && selectedSeats.length > 0;
    const totalPrice = selectedSeats.reduce((sum, seat) => sum + seat.price, 0);

    const seatLabel = readOnly
        ? 'Checkout Dinonaktifkan'
        : hasSeats
          ? selectedSeats.length <= 2
              ? selectedSeats.map((s) => s.id).join(', ')
              : `${selectedSeats[0]?.id} +${selectedSeats.length - 1}`
          : 'Pilih kursi';

    const leftText = readOnly
        ? seatLabel
        : shortDate
          ? `${shortDate} / ${seatLabel}`
          : seatLabel;
    const rightText = readOnly
        ? 'Read-Only'
        : hasSeats
          ? formatCurrency(totalPrice, currency)
          : formatCurrency(0, currency);

    return (
        <section aria-label="Ringkasan checkout" className={className}>
            <SectionTitle
                lead="Ringkasan"
                rest="Checkout"
                rightSlot={
                    readOnly ? (
                        <span className="rounded-[8px] border border-[var(--status-info-border)] bg-[var(--accent-secondary-soft)] px-2 py-0.5 text-[10px] font-semibold text-[var(--accent-secondary-ink)]">
                            Pratinjau Admin
                        </span>
                    ) : hasSeats ? (
                        <span className="rounded-[8px] bg-[var(--accent-primary-soft)] px-2 py-0.5 font-mono text-[11px] font-semibold text-[var(--accent-primary-ink)] tabular-nums">
                            {selectedSeats.length} kursi
                        </span>
                    ) : undefined
                }
                className="mb-2.5"
            />

            {hasSeats && (
                <div className="mb-2.5 flex flex-wrap gap-1.5">
                    {selectedSeats.map((seat) => (
                        <span
                            key={seat.id}
                            className="inline-flex items-center gap-1 rounded-[8px] border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2 py-1 font-mono text-[11px] font-semibold text-[var(--text-primary)] tabular-nums"
                        >
                            <span>{seat.id}</span>
                            {seat.vip && (
                                <span className="text-[9px] font-bold text-[var(--accent-primary-ink)]">
                                    VIP
                                </span>
                            )}
                        </span>
                    ))}
                </div>
            )}

            <button
                type="button"
                disabled={readOnly || disabled || !hasSeats || isProcessing}
                onClick={readOnly ? undefined : onCheckout}
                className="flex min-h-[44px] w-full cursor-pointer items-center justify-between gap-3 rounded-[14px] bg-[var(--accent-primary)] px-4 py-2.5 text-[var(--text-on-accent)] shadow-[var(--shadow-primary-glow)] focus-ring transition-all duration-150 ease-out hover:-translate-y-px hover:bg-[var(--accent-primary-hover)] active:translate-y-0 disabled:translate-y-0 disabled:cursor-not-allowed disabled:opacity-50 disabled:shadow-none"
            >
                <span className="truncate font-mono text-xs leading-[16px] font-medium tabular-nums">
                    {isProcessing ? 'Memproses...' : leftText}
                </span>
                <span className="shrink-0 font-mono text-sm leading-[18px] font-bold tabular-nums">
                    {rightText}
                </span>
            </button>

            {readOnly && (
                <p className="mt-2 text-[11px] leading-snug text-[var(--text-muted)]">
                    Akun Admin hanya dapat meninjau jadwal dan ketersediaan
                    kursi tanpa melakukan transaksi.
                </p>
            )}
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
    readOnly?: boolean;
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
    readOnly = false,
    isProcessing = false,
    className,
}: MovieDetailPanelProps) {
    if (!movie) {
        return (
            <div
                className={cn(
                    'flex h-full min-h-[360px] flex-col items-center justify-center bg-[var(--bg-surface)] p-7 text-center',
                    className,
                )}
            >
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
                        <circle cx="12" cy="7.5" r="1.2" />
                        <circle cx="16.5" cy="12" r="1.2" />
                        <circle cx="12" cy="16.5" r="1.2" />
                        <circle cx="7.5" cy="12" r="1.2" />
                    </svg>
                </div>
                <p className="font-display text-sm font-bold text-[var(--text-primary)]">
                    Belum Ada Film Dipilih
                </p>
                <p className="mt-1.5 text-xs leading-relaxed text-[var(--text-muted)]">
                    Pilih film dan jadwal tayang yang tersedia untuk melihat
                    sinopsis serta melakukan checkout kursi.
                </p>
            </div>
        );
    }

    const canPlayTrailer = Boolean(movie.trailer_youtube_id);

    return (
        <div
            className={cn(
                'flex h-full flex-col bg-[var(--bg-surface)]',
                className,
            )}
        >
            <MovieHero
                title={movie.title}
                posterUrl={movie.poster_url}
                durationMinutes={movie.duration_minutes}
            />

            <div className="flex flex-1 flex-col justify-between gap-4 px-6 pt-1 pb-5 lg:gap-3.5">
                <div className="space-y-3">
                    {/* Title + Play Button */}
                    <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                            <h2 className="font-display text-[20px] leading-[26px] font-bold tracking-[-0.015em] text-[var(--text-primary)]">
                                {movie.title}
                            </h2>
                            {movie.genres.length > 0 && (
                                <p className="mt-1 text-xs leading-[16px] font-medium text-[var(--text-muted)]">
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
                            className="inline-flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-[10px] bg-[var(--accent-primary)] text-[var(--text-on-accent)] shadow-[var(--shadow-primary-glow)] focus-ring transition-all duration-150 ease-out hover:-translate-y-px hover:bg-[var(--accent-primary-hover)] active:translate-y-0 disabled:translate-y-0 disabled:cursor-not-allowed disabled:bg-[var(--bg-subtle)] disabled:text-[var(--text-muted)] disabled:shadow-none"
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
                    <p className="line-clamp-4 text-[13px] leading-[20px] font-normal text-[var(--text-secondary)]">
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
                    readOnly={readOnly}
                    isProcessing={isProcessing}
                />
            </div>
        </div>
    );
}
