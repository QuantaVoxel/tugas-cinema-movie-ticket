<?php

namespace App\Actions\Admin;

use App\Enums\SeatSide;
use App\Enums\SeatType;
use App\Models\Seat;
use App\Models\Studio;
use Illuminate\Support\Facades\DB;

class GenerateStudioSeatsAction
{
    /**
     * Generate deterministic R1-R7 regular seats and R8 VIP seats for a studio.
     */
    public function handle(Studio $studio, bool $replace = false): int
    {
        return DB::transaction(function () use ($studio, $replace): int {
            if ($replace) {
                $studio->seats()->delete();
            } elseif ($studio->seats()->exists()) {
                return $studio->seats()->count();
            }

            $now = now();
            $rows = [];

            $regularRows = max(1, (int) $studio->regular_rows);
            $r1PerSide = max(1, (int) $studio->r1_seats_per_side);
            $regularPerSide = max(1, (int) $studio->regular_seats_per_side);
            $vipPerSide = max(1, (int) $studio->vip_seats_per_side);

            for ($rowOrder = 1; $rowOrder <= $regularRows; $rowOrder++) {
                $rowCode = 'R'.$rowOrder;
                $seatsPerSide = $rowOrder === 1 ? $r1PerSide : $regularPerSide;
                $isInset = $rowOrder === 1 && $r1PerSide < $regularPerSide;
                $totalInRow = $seatsPerSide * 2;

                for ($seatNumber = 1; $seatNumber <= $totalInRow; $seatNumber++) {
                    $side = $seatNumber <= $seatsPerSide ? SeatSide::Left : SeatSide::Right;

                    $rows[] = [
                        'studio_id' => $studio->id,
                        'row_label' => $rowCode,
                        'row_code' => $rowCode,
                        'row_order' => $rowOrder,
                        'seat_number' => $seatNumber,
                        'side' => $side->value,
                        'seat_type' => SeatType::Regular->value,
                        'seat_code' => $rowCode.'-S'.$seatNumber,
                        'is_inset' => $isInset,
                        'display_order' => $seatNumber,
                        'created_at' => $now,
                        'updated_at' => $now,
                    ];
                }
            }

            $vipRowOrder = $regularRows + 1;
            $vipRowCode = 'R'.$vipRowOrder;
            $totalVipSeats = $vipPerSide * 2;

            for ($seatNumber = 1; $seatNumber <= $totalVipSeats; $seatNumber++) {
                $side = $seatNumber <= $vipPerSide ? SeatSide::Left : SeatSide::Right;

                $rows[] = [
                    'studio_id' => $studio->id,
                    'row_label' => 'VIP',
                    'row_code' => $vipRowCode,
                    'row_order' => $vipRowOrder,
                    'seat_number' => $seatNumber,
                    'side' => $side->value,
                    'seat_type' => SeatType::Vip->value,
                    'seat_code' => $vipRowCode.'-S'.$seatNumber,
                    'is_inset' => false,
                    'display_order' => $seatNumber,
                    'created_at' => $now,
                    'updated_at' => $now,
                ];
            }

            Seat::query()->insert($rows);

            $totalSeats = count($rows);

            if ($studio->total_seats !== $totalSeats) {
                $studio->forceFill(['total_seats' => $totalSeats])->save();
            }

            return $totalSeats;
        });
    }
}
