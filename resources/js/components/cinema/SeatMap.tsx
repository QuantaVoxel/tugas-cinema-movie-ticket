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

interface SeatPalette {
    body: string;
    base: string;
    hoverBody?: string;
}

const SEAT_PALETTES: Record<SeatState, SeatPalette> = {
    available: {
        body: '#E8E9EC',
        base: '#D2D5DB',
        hoverBody: '#D8DBE0',
    },
    reserved: {
        body: '#555A5F',
        base: '#3D4145',
    },
    buyout: {
        body: '#6DBFE6',
        base: '#4BA7D4',
    },
    selected: {
        body: '#E8402F',
        base: '#C42E1F',
        hoverBody: '#D93727',
    },
};

function SeatGlyph({
    state,
    vip = false,
    size = 'normal',
}: {
    state: SeatState;
    vip?: boolean;
    size?: 'normal' | 'legend';
}) {
    const palette = SEAT_PALETTES[state];
    const isReserved = state === 'reserved';

    if (size === 'legend') {
        return (
            <span
                aria-hidden="true"
                className="relative inline-flex w-[15px] flex-col items-center"
            >
                <span
                    className="relative flex h-[11px] w-full items-center justify-center rounded-t-[4px] rounded-b-[2px]"
                    style={{ backgroundColor: palette.body }}
                >
                    {isReserved && (
                        <svg
                            width="8"
                            height="8"
                            viewBox="0 0 10 10"
                            fill="none"
                            aria-hidden="true"
                        >
                            <path
                                d="M2.5 2.5 7.5 7.5M7.5 2.5 2.5 7.5"
                                stroke="#FFFFFF"
                                strokeOpacity="0.8"
                                strokeWidth="1.35"
                                strokeLinecap="round"
                            />
                        </svg>
                    )}
                </span>
                <span
                    className="mt-[1.5px] h-[2.5px] w-full rounded-full"
                    style={{ backgroundColor: palette.base }}
                />
            </span>
        );
    }

    return (
        <span
            aria-hidden="true"
            className={cn(
                'relative inline-flex flex-col items-center',
                vip ? 'w-[30px] sm:w-[35px]' : 'w-[13px] sm:w-[15px]',
            )}
        >
            <span
                className={cn(
                    'relative flex w-full items-center justify-center rounded-t-[4px] rounded-b-[2px] transition-colors duration-150',
                    vip ? 'h-[11px] sm:h-[12px]' : 'h-[9px] sm:h-[10px]',
                )}
                style={{ backgroundColor: palette.body }}
            >
                {isReserved && (
                    <svg
                        width={vip ? 10 : 7}
                        height={vip ? 10 : 7}
                        viewBox="0 0 10 10"
                        fill="none"
                        aria-hidden="true"
                    >
                        <path
                            d="M2.5 2.5 7.5 7.5M7.5 2.5 2.5 7.5"
                            stroke="#FFFFFF"
                            strokeOpacity="0.75"
                            strokeWidth="1.4"
                            strokeLinecap="round"
                        />
                    </svg>
                )}
            </span>
            <span
                className="mt-[1.5px] h-[2px] w-full rounded-full transition-colors duration-150"
                style={{ backgroundColor: palette.base }}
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
    const ariaLabel = `Row ${readableRow}, Seat ${seat.number}, ${visualState}`;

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
                'group inline-flex shrink-0 items-center justify-center rounded-[4px] p-0.5 transition-transform duration-150 ease-out focus-visible:ring-2 focus-visible:ring-[#6DBFE6] focus-visible:ring-offset-1 focus-visible:outline-none',
                isInteractive
                    ? 'cursor-pointer hover:scale-110 active:scale-100'
                    : 'cursor-not-allowed',
                visualState === 'selected' && 'scale-110',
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
                row.has_walkway_after ? 'mb-3.5 sm:mb-4' : 'mb-1.5',
                row.is_vip && 'mt-2',
            )}
        >
            <span
                aria-hidden="true"
                className="w-6 shrink-0 text-left text-[8px] leading-[10px] font-medium text-[#C9CCD2] sm:text-[9px]"
            >
                {row.label}
            </span>

            <div
                className={cn(
                    'flex flex-1 items-center justify-center gap-4 sm:gap-7',
                    row.is_inset && 'px-2 sm:px-4',
                )}
            >
                <div className="flex items-center gap-[3px] sm:gap-[5px]">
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

                <div className="flex items-center gap-[3px] sm:gap-[5px]">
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
                className="w-6 shrink-0 text-right text-[8px] leading-[10px] font-medium text-[#C9CCD2] sm:text-[9px]"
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
            aria-label="Informasi status kursi"
            className={cn('bg-white px-6 py-4 sm:px-9 lg:py-3.5', className)}
        >
            <div className="relative mb-2 flex items-center justify-between">
                <h2 className="text-[12px] leading-[16px] text-[#23262D]">
                    <span className="font-semibold">Seats</span>{' '}
                    <span className="font-normal">Info</span>
                </h2>

                <button
                    type="button"
                    onClick={() => setInfoOpen((prev) => !prev)}
                    aria-expanded={infoOpen}
                    aria-label="Detail keterangan status kursi"
                    className="inline-flex h-6 w-7 cursor-pointer items-center justify-center rounded-[8px] text-[#A9ADB5] transition-colors hover:bg-[#F3F4F6] hover:text-[#6B7078] focus-visible:ring-2 focus-visible:ring-[#6DBFE6] focus-visible:outline-none"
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
                    <div className="absolute top-7 right-0 z-20 w-64 rounded-[14px] border border-[#EEF0F2] bg-white p-3 text-[11px] leading-relaxed text-[#6B7078] shadow-[0_12px_32px_rgba(30,40,60,0.12)]">
                        <p className="font-semibold text-[#23262D]">
                            Keterangan Kursi
                        </p>
                        <p className="mt-1">
                            Maksimal {maxSeatsPerBooking} kursi per transaksi.
                            Kursi dengan tanda silang sedang ditahan atau sudah
                            dipesan.
                        </p>
                    </div>
                )}
            </div>

            <div className="flex min-h-[42px] flex-wrap items-center justify-between gap-2 rounded-[14px] border border-[#E6E8EB] bg-white px-4 py-2 sm:px-6">
                {LEGEND_ITEMS.map((item, index) => (
                    <div key={item.state} className="contents">
                        <div className="inline-flex items-center gap-2">
                            <SeatGlyph state={item.state} size="legend" />
                            <span className="text-[8.5px] leading-[10px] font-medium tracking-[0.04em] text-[#6B7078] uppercase">
                                {item.label}
                            </span>
                        </div>
                        {index < LEGEND_ITEMS.length - 1 && (
                            <span
                                aria-hidden="true"
                                className="hidden h-1 w-1 rotate-45 bg-[#D8DCE2] sm:inline-block"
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
            <div className="flex flex-1 flex-col justify-center bg-[#F8F8F9] px-4 py-4 sm:px-9 sm:py-5 lg:py-4">
                <ScreenGraphic className="mb-5 lg:mb-4" />

                {rows.length === 0 ? (
                    <div className="flex min-h-[220px] items-center justify-center rounded-[16px] border border-dashed border-[#E6E8EB] bg-white/60 p-6 text-center text-xs text-[#8A8F98]">
                        {emptyMessage}
                    </div>
                ) : (
                    <div
                        role="group"
                        aria-label="Peta pemilihan kursi bioskop"
                        className={cn(
                            'mx-auto w-full max-w-[520px] transition-opacity duration-150 ease-out',
                            isTransitioning ? 'opacity-60' : 'opacity-100',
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
                )}
            </div>

            <SeatLegend maxSeatsPerBooking={maxSeatsPerBooking} />
        </div>
    );
}
