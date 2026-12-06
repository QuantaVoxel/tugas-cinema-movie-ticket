import type { SeatItem, SeatRow } from '@/types';

export interface StudioItem {
    id: number;
    cinema_id: number;
    name: string;
    regular_rows: number;
    r1_seats_per_side: number;
    regular_seats_per_side: number;
    vip_seats_per_side: number;
    total_seats: number;
    is_active: boolean;
    showtimes_count: number;
    seats_count: number;
    has_locked_layout: boolean;
    seat_rows: SeatRow[];
}

export interface CinemaItem {
    id: number;
    name: string;
    slug: string;
    city: string;
    address: string | null;
    timezone: string;
    is_active: boolean;
    studios: StudioItem[];
}

export interface VenuesPageProps {
    cinemas: CinemaItem[];
    timezones: string[];
    pendingVerificationsCount?: number;
}

export function buildTemplateSeatRows(r1SeatsPerSide: 8 | 9): SeatRow[] {
    const rows: SeatRow[] = [];

    for (let rowOrder = 1; rowOrder <= 7; rowOrder++) {
        const rowCode = `R${rowOrder}`;
        const perSide = rowOrder === 1 ? r1SeatsPerSide : 9;
        const isInset = rowOrder === 1 && r1SeatsPerSide < 9;
        const left: SeatItem[] = [];
        const right: SeatItem[] = [];

        for (let seatNumber = 1; seatNumber <= perSide * 2; seatNumber++) {
            const seat: SeatItem = {
                seat_id: rowOrder * 100 + seatNumber,
                id: `${rowCode}-S${seatNumber}`,
                row: rowCode,
                number: seatNumber,
                state: 'available',
                vip: false,
                price: 0,
            };

            if (seatNumber <= perSide) {
                left.push(seat);
            } else {
                right.push(seat);
            }
        }

        rows.push({
            label: rowCode,
            row_code: rowCode,
            is_vip: false,
            is_inset: isInset,
            has_walkway_after: rowOrder === 2,
            left,
            right,
        });
    }

    const vipLeft: SeatItem[] = [];
    const vipRight: SeatItem[] = [];

    for (let seatNumber = 1; seatNumber <= 8; seatNumber++) {
        const seat: SeatItem = {
            seat_id: 800 + seatNumber,
            id: `R8-S${seatNumber}`,
            row: 'VIP',
            number: seatNumber,
            state: 'available',
            vip: true,
            price: 0,
        };

        if (seatNumber <= 4) {
            vipLeft.push(seat);
        } else {
            vipRight.push(seat);
        }
    }

    rows.push({
        label: 'VIP',
        row_code: 'R8',
        is_vip: true,
        is_inset: false,
        has_walkway_after: false,
        left: vipLeft,
        right: vipRight,
    });

    return rows;
}
