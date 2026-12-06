<?php

namespace App\Exceptions;

use Illuminate\Contracts\Debug\ShouldntReport;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use RuntimeException;
use Throwable;

class SeatUnavailableException extends RuntimeException implements ShouldntReport
{
    /**
     * @param  array<int, string>  $seatCodes
     */
    public function __construct(
        public readonly array $seatCodes = [],
        public readonly ?int $showtimeId = null,
        ?string $message = null,
        ?Throwable $previous = null,
    ) {
        $resolvedMessage = $message ?? ($seatCodes !== []
            ? 'Kursi berikut sudah tidak tersedia atau baru saja dipesan pengguna lain: '.implode(', ', $seatCodes).'.'
            : 'Kursi yang dipilih sudah tidak tersedia.');

        parent::__construct($resolvedMessage, 422, $previous);
    }

    /**
     * @return array<string, mixed>
     */
    public function context(): array
    {
        return [
            'showtime_id' => $this->showtimeId,
            'seat_codes' => $this->seatCodes,
        ];
    }

    public function render(Request $request): JsonResponse|RedirectResponse
    {
        if ($request->expectsJson()) {
            return response()->json([
                'message' => $this->getMessage(),
                'unavailable_seats' => $this->seatCodes,
                'errors' => [
                    'seat_ids' => [$this->getMessage()],
                ],
            ], 422);
        }

        return back()
            ->withInput()
            ->with('error', $this->getMessage())
            ->with('unavailable_seats', $this->seatCodes)
            ->withErrors([
                'seat_ids' => $this->getMessage(),
            ]);
    }
}
