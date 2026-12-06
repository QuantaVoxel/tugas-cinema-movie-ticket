<?php

namespace App\Services;

use App\Enums\SeatLockStatus;
use App\Enums\SeatSide;
use App\Enums\SeatType;
use App\Models\BookingSeat;
use App\Models\Seat;
use App\Models\Showtime;
use Illuminate\Support\Collection;

class SeatMapBuilder
{
    /**
     * Build the structured seat map rows for a showtime in 2 constant queries.
     *
     * @return list<array{
     *     label: string,
     *     row_code: string,
     *     is_vip: bool,
     *     is_inset: bool,
     *     has_walkway_after: bool,
     *     left: list<array{
     *         seat_id: int,
     *         id: string,
     *         row: string,
     *         number: int,
     *         state: 'available'|'reserved'|'buyout',
     *         vip: bool,
     *         price: int,
     *     }>,
     *     right: list<array{
     *         seat_id: int,
     *         id: string,
     *         row: string,
     *         number: int,
     *         state: 'available'|'reserved'|'buyout',
     *         vip: bool,
     *         price: int,
     *     }>,
     * }>
     */
    public function build(Showtime $showtime): array
    {
        /** @var Collection<int, Seat> $seats */
        $seats = Seat::query()
            ->where('studio_id', $showtime->studio_id)
            ->orderBy('row_order')
            ->orderBy('display_order')
            ->get([
                'id',
                'studio_id',
                'row_label',
                'row_code',
                'row_order',
                'seat_number',
                'side',
                'seat_type',
                'seat_code',
                'is_inset',
                'display_order',
            ]);

        if ($seats->isEmpty()) {
            return [];
        }

        /** @var array<int, SeatLockStatus|string> $activeLocks */
        $activeLocks = BookingSeat::query()
            ->where('showtime_id', $showtime->id)
            ->where('is_active', 1)
            ->pluck('lock_status', 'seat_id')
            ->all();

        $rows = [];

        /** @var Collection<int, Seat> $rowSeats */
        foreach ($seats->groupBy('row_order') as $rowSeats) {
            /** @var Seat|null $firstSeat */
            $firstSeat = $rowSeats->first();

            if (! $firstSeat instanceof Seat) {
                continue;
            }

            $left = [];
            $right = [];

            foreach ($rowSeats as $seat) {
                $isVip = $seat->seat_type === SeatType::Vip;
                $seatPayload = [
                    'seat_id' => $seat->id,
                    'id' => $seat->seat_code,
                    'row' => $seat->row_label,
                    'number' => $seat->seat_number,
                    'state' => $this->resolveSeatState($activeLocks[$seat->id] ?? null),
                    'vip' => $isVip,
                    'price' => $isVip ? $showtime->vip_price : $showtime->regular_price,
                ];

                if ($seat->side === SeatSide::Left) {
                    $left[] = $seatPayload;
                } else {
                    $right[] = $seatPayload;
                }
            }

            $rows[] = [
                'label' => $firstSeat->row_label,
                'row_code' => $firstSeat->row_code,
                'is_vip' => $firstSeat->seat_type === SeatType::Vip,
                'is_inset' => $rowSeats->contains(static fn (Seat $seat): bool => $seat->is_inset),
                'has_walkway_after' => $firstSeat->row_code === 'R2',
                'left' => $left,
                'right' => $right,
            ];
        }

        return $rows;
    }

    /**
     * @return 'available'|'reserved'|'buyout'
     */
    private function resolveSeatState(SeatLockStatus|string|null $lockStatus): string
    {
        $value = $lockStatus instanceof SeatLockStatus ? $lockStatus->value : $lockStatus;

        return match ($value) {
            SeatLockStatus::Buyout->value => 'buyout',
            SeatLockStatus::Reserved->value => 'reserved',
            default => 'available',
        };
    }
}
