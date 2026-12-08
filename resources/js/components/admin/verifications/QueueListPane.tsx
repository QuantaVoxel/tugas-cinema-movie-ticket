import { Link } from '@inertiajs/react';
import type { KeyboardEvent } from 'react';
import { Badge } from '@/components/ui';
import { cn } from '@/lib/utils';
import type { PaginatedData } from '@/types';
import {
    STATUS_BADGE_MAP,
    formatBookingCurrency,
    formatDateTime,
    formatWaitDuration,
    type VerificationBookingItem,
} from './types';

export interface QueueListPaneProps {
    bookings: PaginatedData<VerificationBookingItem>;
    selectedId: number | null;
    isFifoQueue: boolean;
    search: string;
    onSelect: (booking: VerificationBookingItem) => void;
    onClearSearch?: () => void;
}

export function QueueListPane({
    bookings,
    selectedId,
    isFifoQueue,
    search,
    onSelect,
    onClearSearch,
}: QueueListPaneProps) {
    const handleKeyDown = (
        event: KeyboardEvent<HTMLButtonElement>,
        index: number,
    ) => {
        if (event.key === 'ArrowDown') {
            event.preventDefault();
            const next = bookings.data[index + 1];
            if (next) {
                onSelect(next);
            }
        } else if (event.key === 'ArrowUp') {
            event.preventDefault();
            const prev = bookings.data[index - 1];
            if (prev) {
                onSelect(prev);
            }
        }
    };

    if (bookings.data.length === 0) {
        return (
            <div className="flex h-full min-h-[260px] flex-col items-center justify-center p-6 text-center">
                <div className="mb-3 inline-flex h-11 w-11 items-center justify-center rounded-[14px] border border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[var(--text-muted)]">
                    <svg
                        width="20"
                        height="20"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="1.75"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        aria-hidden="true"
                    >
                        <path d="M9 12.75 11.25 15 15 9.75" />
                        <path d="M12 3 4.5 6.5v5.25c0 4.6 3.2 8.85 7.5 10 4.3-1.15 7.5-5.4 7.5-10V6.5L12 3Z" />
                    </svg>
                </div>
                <p className="font-display text-sm font-bold text-[var(--text-primary)]">
                    {search !== ''
                        ? 'Tidak ada pesanan yang cocok'
                        : isFifoQueue
                          ? 'Antrean verifikasi kosong'
                          : 'Belum ada pesanan pada status ini'}
                </p>
                <p className="mt-1 max-w-xs text-xs leading-relaxed text-[var(--text-muted)]">
                    {search !== ''
                        ? 'Coba ubah kata kunci pencarian atau reset filter untuk melihat daftar.'
                        : 'Pesanan baru dengan bukti transfer akan masuk otomatis ke urutan FIFO.'}
                </p>
                {search !== '' && onClearSearch && (
                    <button
                        type="button"
                        onClick={onClearSearch}
                        className="mt-3 cursor-pointer rounded-[10px] border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-3 py-1.5 text-xs font-semibold text-[var(--text-primary)] focus-ring transition-colors hover:border-[var(--border-control)] hover:bg-[var(--bg-elevated)]"
                    >
                        Reset Pencarian
                    </button>
                )}
            </div>
        );
    }

    return (
        <div
            role="listbox"
            aria-label="Daftar antrean verifikasi pembayaran"
            className="divide-y divide-[var(--border-subtle)]"
        >
            {bookings.data.map((booking, index) => {
                const queueNumber =
                    (bookings.current_page - 1) * bookings.per_page + index + 1;
                const isSelected = booking.id === selectedId;
                const statusBadge = STATUS_BADGE_MAP[booking.status];
                const seatCodes = (booking.seats ?? []).map((s) => s.seat_code);
                const seatLabel =
                    seatCodes.length > 0
                        ? seatCodes.join(', ')
                        : `${booking.seat_count} kursi`;
                const waitTime = formatWaitDuration(
                    booking.submitted_at ?? booking.created_at,
                );
                const timestampLabel = formatDateTime(
                    booking.submitted_at ?? booking.created_at,
                );

                return (
                    <button
                        key={booking.id}
                        type="button"
                        role="option"
                        aria-selected={isSelected}
                        data-testid={`verification-row-${booking.booking_code}`}
                        onClick={() => onSelect(booking)}
                        onKeyDown={(event) => handleKeyDown(event, index)}
                        className={cn(
                            'group relative flex w-full cursor-pointer items-start gap-3 px-4 py-3 text-left focus-ring transition-colors duration-150',
                            isSelected
                                ? 'bg-[var(--accent-secondary-soft)]'
                                : 'bg-[var(--bg-surface)] hover:bg-[var(--bg-elevated)]',
                        )}
                    >
                        {isSelected && (
                            <span
                                aria-hidden="true"
                                className="absolute top-2 bottom-2 left-0 w-[3px] rounded-r-full bg-[var(--accent-primary)]"
                            />
                        )}

                        {isFifoQueue && (
                            <span
                                title={`Urutan FIFO #${queueNumber}`}
                                className={cn(
                                    'mt-0.5 inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-[9px] font-mono text-[11px] font-bold tabular-nums',
                                    queueNumber === 1
                                        ? 'bg-[var(--accent-primary)] text-[var(--text-on-accent)] shadow-[var(--shadow-primary-glow)]'
                                        : isSelected
                                          ? 'bg-[var(--accent-secondary)] text-[var(--text-on-accent)]'
                                          : 'border border-[var(--border-subtle)] bg-[var(--bg-subtle)] text-[var(--text-primary)]',
                                )}
                            >
                                #{queueNumber}
                            </span>
                        )}

                        <div className="min-w-0 flex-1 space-y-1">
                            <div className="flex items-center justify-between gap-2">
                                <div className="flex min-w-0 items-center gap-1.5">
                                    <span className="truncate font-mono text-xs font-bold text-[var(--text-primary)]">
                                        {booking.booking_code}
                                    </span>
                                    {!isFifoQueue && (
                                        <Badge
                                            variant={statusBadge.variant}
                                            className="px-1.5 py-0.5 text-[10px]"
                                        >
                                            {statusBadge.label}
                                        </Badge>
                                    )}
                                </div>
                                <span
                                    title={timestampLabel}
                                    className="shrink-0 font-mono text-[11px] font-medium text-[var(--text-muted)] tabular-nums"
                                >
                                    {waitTime}
                                </span>
                            </div>

                            <div className="flex items-center justify-between gap-2 text-xs">
                                <span className="truncate font-semibold text-[var(--text-primary)]">
                                    {booking.user.name}
                                </span>
                                <span className="shrink-0 font-mono font-bold text-[var(--text-primary)] tabular-nums">
                                    {formatBookingCurrency(
                                        booking.total_amount,
                                        booking.currency,
                                    )}
                                </span>
                            </div>

                            <div className="flex items-center justify-between gap-2 text-[11px] text-[var(--text-secondary)]">
                                <span className="truncate">
                                    {booking.showtime
                                        ? `${booking.showtime.movie.title} · ${seatLabel}`
                                        : seatLabel}
                                </span>
                                {booking.latest_payment && (
                                    <span className="shrink-0 rounded-[6px] border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-1.5 py-0.5 text-[10px] font-medium text-[var(--text-secondary)]">
                                        {
                                            booking.latest_payment
                                                .payment_method_snapshot.name
                                        }
                                    </span>
                                )}
                            </div>
                        </div>
                    </button>
                );
            })}
        </div>
    );
}

export function QueuePaginationFooter({
    bookings,
}: {
    bookings: PaginatedData<VerificationBookingItem>;
}) {
    if (bookings.last_page <= 1) {
        return null;
    }

    return (
        <nav
            aria-label="Navigasi halaman verifikasi"
            className="flex flex-wrap items-center justify-between gap-2"
        >
            <span className="font-mono text-[11px] text-[var(--text-muted)] tabular-nums">
                Hal {bookings.current_page}/{bookings.last_page} ·{' '}
                {bookings.total} data
            </span>
            <div className="flex flex-wrap items-center gap-1">
                {bookings.links.map((link, idx) =>
                    link.url ? (
                        <Link
                            key={idx}
                            href={link.url}
                            preserveScroll
                            className={cn(
                                'inline-flex h-7 min-w-7 items-center justify-center rounded-[8px] px-2 text-[11px] font-medium tabular-nums focus-ring transition-colors',
                                link.active
                                    ? 'bg-[var(--accent-secondary)] font-bold text-[var(--text-on-accent)] shadow-[0_4px_12px_var(--accent-secondary-glow)]'
                                    : 'border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:border-[var(--border-control)] hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)]',
                            )}
                        >
                            {link.label
                                .replace('&laquo;', '«')
                                .replace('&raquo;', '»')}
                        </Link>
                    ) : (
                        <span
                            key={idx}
                            className="inline-flex h-7 min-w-7 items-center justify-center rounded-[8px] px-2 text-[11px] text-[var(--text-faint)] opacity-55"
                        >
                            {link.label
                                .replace('&laquo;', '«')
                                .replace('&raquo;', '»')}
                        </span>
                    ),
                )}
            </div>
        </nav>
    );
}
