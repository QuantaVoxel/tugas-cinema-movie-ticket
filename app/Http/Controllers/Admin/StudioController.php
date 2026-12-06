<?php

namespace App\Http\Controllers\Admin;

use App\Actions\Admin\GenerateStudioSeatsAction;
use App\Http\Controllers\Controller;
use App\Http\Requests\Admin\StoreStudioRequest;
use App\Http\Requests\Admin\UpdateStudioRequest;
use App\Models\Studio;
use Illuminate\Http\RedirectResponse;
use Illuminate\Support\Facades\DB;

class StudioController extends Controller
{
    public function __construct(
        private readonly GenerateStudioSeatsAction $generateStudioSeats,
    ) {}

    public function store(StoreStudioRequest $request): RedirectResponse
    {
        $validated = $request->validated();
        $r1SeatsPerSide = (int) $validated['r1_seats_per_side'];

        $studio = DB::transaction(function () use ($validated, $r1SeatsPerSide): Studio {
            $studio = Studio::query()->create([
                'cinema_id' => (int) $validated['cinema_id'],
                'name' => $validated['name'],
                'regular_rows' => 7,
                'r1_seats_per_side' => $r1SeatsPerSide,
                'regular_seats_per_side' => 9,
                'vip_seats_per_side' => 4,
                'total_seats' => $r1SeatsPerSide === 8 ? 132 : 134,
                'is_active' => (bool) $validated['is_active'],
            ]);

            $this->generateStudioSeats->handle($studio);

            return $studio->refresh();
        });

        return back()->with(
            'success',
            "Studio {$studio->name} berhasil ditambahkan ({$studio->total_seats} kursi).",
        );
    }

    public function update(UpdateStudioRequest $request, Studio $studio): RedirectResponse
    {
        $validated = $request->validated();
        $r1SeatsPerSide = (int) $validated['r1_seats_per_side'];

        DB::transaction(function () use ($studio, $validated, $r1SeatsPerSide): void {
            $layoutChanged = $studio->r1_seats_per_side !== $r1SeatsPerSide;

            $studio->update([
                'cinema_id' => (int) $validated['cinema_id'],
                'name' => $validated['name'],
                'r1_seats_per_side' => $r1SeatsPerSide,
                'is_active' => (bool) $validated['is_active'],
            ]);

            if ($layoutChanged) {
                $this->generateStudioSeats->handle($studio, replace: true);
            }
        });

        return back()->with('success', "Studio {$studio->name} berhasil diperbarui.");
    }

    public function destroy(Studio $studio): RedirectResponse
    {
        if ($studio->showtimes()->exists() || $studio->seats()->whereHas('bookingSeats')->exists()) {
            $message = 'Studio tidak dapat dihapus karena sudah memiliki jadwal tayang atau riwayat kursi terpesan.';

            return back()
                ->with('error', $message)
                ->withErrors(['studio' => $message]);
        }

        $studioName = $studio->name;
        $studio->delete();

        return back()->with('success', "Studio {$studioName} berhasil dihapus.");
    }
}
