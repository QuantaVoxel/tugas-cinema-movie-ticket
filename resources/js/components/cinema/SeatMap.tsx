import { useState } from 'react';
import { cn } from '@/lib/utils';
import type { SeatItem, SeatRow as SeatRowData, SeatState } from '@/types';
import { ScreenGraphic } from './ScreenGraphic';

export interface SeatProps {
    seat: SeatItem;
    rowLabel: string;
    selected?: boolean;
    onToggle?: (seat: SeatItem) => void;
    readOnly?: boolean;
}

const SEAT_BODY_CLASSES: Record<SeatState, string> = {
    available:
        'border-[1.5px] border-[var(--seat-available-border)] bg-[var(--seat-available-fill)] group-hover:bg-[var(--seat-available-hover)]',
    reserved:
        'border border-[var(--seat-reserved-border)] bg-[var(--seat-reserved-fill)]',
    buyout: 'bg-[var(--seat-buyout-fill)]',
    selected:
        'bg-[var(--seat-selected-fill)] ring-2 ring-[var(--seat-selected-ring)]',
};

const SEAT_BASE_CLASSES: Record<SeatState, string> = {
    available: 'bg-[var(--seat-available-base)]',
    reserved: 'bg-[var(--seat-reserved-base)]',
    buyout: 'bg-[var(--seat-buyout-base)]',
    selected: 'bg-[var(--seat-selected-base)]',
};

function SeatStateSymbol({ state, size }: { state: SeatState; size: number }) {
    if (state === 'reserved') {
        return (
            <svg
                width={size}
                height={size}
                viewBox="0 0 10 10"
                fill="none"
                aria-hidden="true"
            >
                <path
                    d="M2.5 2.5 7.5 7.5M7.5 2.5 2.5 7.5"
                    stroke="var(--seat-reserved-icon)"
                    strokeWidth="1.55"
                    strokeLinecap="round"
                />
            </svg>
        );
    }

    if (state === 'buyout') {
        return (
            <svg
                width={size}
                height={size}
                viewBox="0 0 10 10"
                fill="none"
                aria-hidden="true"
            >
                <circle cx="5" cy="5" r="2" fill="var(--seat-buyout-icon)" />
            </svg>
        );
    }

    if (state === 'selected') {
        return (
            <svg
                width={size}
                height={size}
                viewBox="0 0 10 10"
                fill="none"
                aria-hidden="true"
            >
                <path
                    d="M2.1 5.2 4.1 7.2 7.9 2.9"
                    stroke="var(--seat-selected-icon)"
                    strokeWidth="1.65"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                />
            </svg>
        );
    }

    return null;
}

function SeatGlyph({
    state,
    vip = false,
    size = 'normal',
}: {
    state: SeatState;
    vip?: boolean;
    size?: 'normal' | 'legend';
}) {
    if (size === 'legend') {
        return (
            <span
                aria-hidden="true"
                className="relative inline-flex w-[18px] flex-col items-center"
            >
                <span
                    className={cn(
                        'relative flex h-[12px] w-full items-center justify-center rounded-t-[4px] rounded-b-[2px]',
                        SEAT_BODY_CLASSES[state],
                    )}
                >
                    <SeatStateSymbol state={state} size={8} />
                </span>
                <span
                    className={cn(
                        'mt-[2px] h-[2.5px] w-full rounded-full',
                        SEAT_BASE_CLASSES[state],
                    )}
                />
            </span>
        );
    }

    return (
        <span
            aria-hidden="true"
            className={cn(
                'relative inline-flex flex-col items-center',
                vip ? 'w-[34px] sm:w-[38px]' : 'w-[16px] sm:w-[17px]',
            )}
        >
            <span
                className={cn(
                    'relative flex w-full items-center justify-center rounded-t-[4px] rounded-b-[2px] transition-colors duration-150',
                    vip ? 'h-[13px] sm:h-[14px]' : 'h-[11px] sm:h-[12px]',
                    SEAT_BODY_CLASSES[state],
                )}
            >
                <SeatStateSymbol state={state} size={vip ? 9 : 7} />
            </span>
            <span
                className={cn(
                    'mt-[2px] h-[2.5px] w-full rounded-full transition-colors duration-150',
                    SEAT_BASE_CLASSES[state],
                )}
            />
        </span>
    );
}

export function Seat({
    seat,
    rowLabel,
    selected = false,
    onToggle,
    readOnly = false,
}: SeatProps) {
    const visualState: SeatState =
        seat.state === 'available' && selected ? 'selected' : seat.state;
    const isInteractive = !readOnly && seat.state === 'available';

    const readableRow = rowLabel.startsWith('R') ? rowLabel.slice(1) : rowLabel;
    const ariaLabel = `Baris ${readableRow}, Kursi ${seat.number}, ${visualState}`;

    return (
        <button
            type="button"
            disabled={!isInteractive}
            aria-label={ariaLabel}
            aria-pressed={selected}
            data-seat-id={seat.id}
            data-seat-state={visualState}
            onClick={() => {
                if (isInteractive) {
                    onToggle?.(seat);
                }
            }}
            className={cn(
                'group inline-flex shrink-0 items-center justify-center rounded-[5px] p-[2.5px] focus-ring transition-transform duration-150 ease-out sm:p-[3px]',
                isInteractive
                    ? 'cursor-pointer hover:scale-[1.08] active:scale-100'
                    : readOnly
                      ? 'cursor-default'
                      : 'cursor-not-allowed',
                visualState === 'selected' && 'scale-[1.08]',
            )}
        >
            <SeatGlyph state={visualState} vip={seat.vip} />
        </button>
    );
}

export interface SeatRowProps {
    row: SeatRowData;
    selectedSeatIds: string[];
    onToggleSeat?: (seat: SeatItem) => void;
    readOnly?: boolean;
}

export function SeatRow({
    row,
    selectedSeatIds,
    onToggleSeat,
    readOnly = false,
}: SeatRowProps) {
    return (
        <div
            className={cn(
                'flex w-full items-center justify-between gap-2 sm:gap-3',
                row.has_walkway_after ? 'mb-3.5 sm:mb-4' : 'mb-1',
                row.is_vip && 'mt-2.5',
            )}
        >
            <span
                aria-hidden="true"
                className="w-7 shrink-0 text-left font-mono text-[10px] leading-[12px] font-semibold tracking-[0.02em] text-[var(--text-faint)]"
            >
                {row.label}
            </span>

            <div
                className={cn(
                    'flex flex-1 items-center justify-center gap-5 sm:gap-7',
                    row.is_inset && 'px-2 sm:px-4',
                )}
            >
                <div className="flex items-center gap-[2px] sm:gap-[3px]">
                    {row.left.map((seat) => (
                        <Seat
                            key={seat.id}
                            seat={seat}
                            rowLabel={row.label}
                            selected={selectedSeatIds.includes(seat.id)}
                            onToggle={onToggleSeat}
                            readOnly={readOnly}
                        />
                    ))}
                </div>

                <div className="flex items-center gap-[2px] sm:gap-[3px]">
                    {row.right.map((seat) => (
                        <Seat
                            key={seat.id}
                            seat={seat}
                            rowLabel={row.label}
                            selected={selectedSeatIds.includes(seat.id)}
                            onToggle={onToggleSeat}
                            readOnly={readOnly}
                        />
                    ))}
                </div>
            </div>

            <span
                aria-hidden="true"
                className="w-7 shrink-0 text-right font-mono text-[10px] leading-[12px] font-semibold tracking-[0.02em] text-[var(--text-faint)]"
            >
                {row.label}
            </span>
        </div>
    );
}

export interface SeatLegendProps {
    maxSeatsPerBooking?: number;
    className?: string;
}

const LEGEND_ITEMS: Array<{ state: SeatState; label: string }> = [
    { state: 'available', label: 'AVAILABLE' },
    { state: 'reserved', label: 'RESERVED' },
    { state: 'buyout', label: 'BUYOUT' },
    { state: 'selected', label: 'SELECTED' },
];

export function SeatLegend({
    maxSeatsPerBooking = 6,
    className,
}: SeatLegendProps) {
    const [infoOpen, setInfoOpen] = useState(false);

    return (
        <section
            aria-label="Keterangan status kursi"
            className={cn(
                'bg-[var(--bg-surface)] px-4 py-3.5 sm:px-7 lg:px-8',
                className,
            )}
        >
            <div className="relative mb-2 flex items-center justify-between">
                <h2 className="font-display text-[13px] leading-[18px] text-[var(--text-primary)]">
                    <span className="font-semibold">Keterangan</span>{' '}
                    <span className="font-normal text-[var(--text-secondary)]">
                        Kursi
                    </span>
                </h2>

                <button
                    type="button"
                    onClick={() => setInfoOpen((prev) => !prev)}
                    aria-expanded={infoOpen}
                    aria-label="Detail keterangan status kursi"
                    className="inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded-[8px] text-[var(--text-muted)] focus-ring transition-colors hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)]"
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

                {infoOpen && (
                    <div className="absolute top-8 right-0 z-20 w-72 rounded-[16px] border border-[var(--border-control)] bg-[var(--bg-elevated)] p-3.5 text-xs leading-relaxed text-[var(--text-secondary)] shadow-[var(--shadow-elevated)]">
                        <p className="font-display font-semibold text-[var(--text-primary)]">
                            Panduan Status Kursi
                        </p>
                        <p className="mt-1">
                            Maksimal {maxSeatsPerBooking} kursi per transaksi.
                            Kursi dengan tanda silang sedang ditahan, dan kursi
                            bertitik biru sudah lunas terjual.
                        </p>
                    </div>
                )}
            </div>

            <div className="flex min-h-[44px] flex-wrap items-center justify-between gap-x-4 gap-y-2 rounded-[14px] border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-4 py-2.5 sm:px-6">
                {LEGEND_ITEMS.map((item, index) => (
                    <div key={item.state} className="contents">
                        <div className="inline-flex items-center gap-2">
                            <SeatGlyph state={item.state} size="legend" />
                            <span className="text-[10px] leading-[12px] font-semibold tracking-[0.05em] text-[var(--text-secondary)] uppercase">
                                {item.label}
                            </span>
                        </div>
                        {index < LEGEND_ITEMS.length - 1 && (
                            <span
                                aria-hidden="true"
                                className="hidden h-1 w-1 rotate-45 bg-[var(--border-control)] sm:inline-block"
                            />
                        )}
                    </div>
                ))}
            </div>
        </section>
    );
}

export interface SeatMapProps {
    rows: SeatRowData[];
    selectedSeatIds: string[];
    onToggleSeat?: (seat: SeatItem) => void;
    maxSeatsPerBooking?: number;
    readOnly?: boolean;
    isTransitioning?: boolean;
    emptyMessage?: string;
    className?: string;
}

export function SeatMap({
    rows,
    selectedSeatIds,
    onToggleSeat,
    maxSeatsPerBooking = 6,
    readOnly = false,
    isTransitioning = false,
    emptyMessage = 'Belum ada peta kursi untuk jadwal ini.',
    className,
}: SeatMapProps) {
    return (
        <div className={cn('flex flex-1 flex-col', className)}>
            <div className="flex flex-1 flex-col justify-center border-y border-[var(--border-subtle)] bg-[var(--bg-seatmap)] px-3 py-4 sm:px-7 sm:py-5 lg:px-8 lg:py-4">
                <ScreenGraphic className="mb-4 lg:mb-4" />

                {rows.length === 0 ? (
                    <div className="flex min-h-[220px] items-center justify-center rounded-[16px] border border-dashed border-[var(--border-control)] bg-[var(--bg-surface)]/70 p-6 text-center text-xs text-[var(--text-muted)]">
                        {emptyMessage}
                    </div>
                ) : (
                    <>
                        <div className="scrollbar-thin w-full overflow-x-auto pb-1">
                            <div
                                role="group"
                                aria-label="Peta pemilihan kursi bioskop"
                                className={cn(
                                    'mx-auto max-w-[540px] min-w-[436px] px-1 transition-opacity duration-150 ease-out',
                                    isTransitioning
                                        ? 'opacity-60'
                                        : 'opacity-100',
                                )}
                            >
                                {rows.map((row) => (
                                    <SeatRow
                                        key={row.row_code}
                                        row={row}
                                        selectedSeatIds={selectedSeatIds}
                                        onToggleSeat={onToggleSeat}
                                        readOnly={readOnly}
                                    />
                                ))}
                            </div>
                        </div>
                        <p className="mt-2 text-center text-[11px] text-[var(--text-muted)] sm:hidden">
                            Geser area kursi ke kiri/kanan untuk melihat seluruh
                            baris.
                        </p>
                    </>
                )}
            </div>

            <SeatLegend maxSeatsPerBooking={maxSeatsPerBooking} />
        </div>
    );
}
