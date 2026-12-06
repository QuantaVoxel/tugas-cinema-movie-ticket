<?php

namespace App\Http\Controllers\Admin;

use App\Enums\BookingStatus;
use App\Enums\SeatType;
use App\Http\Controllers\Controller;
use App\Http\Requests\Admin\StoreCinemaRequest;
use App\Http\Requests\Admin\UpdateCinemaRequest;
use App\Models\Booking;
use App\Models\Cinema;
use App\Models\Seat;
use App\Models\Studio;
use Illuminate\Http\RedirectResponse;
use Illuminate\Support\Collection;
use Illuminate\Support\Str;
use Inertia\Inertia;
use Inertia\Response;

class CinemaController extends Controller
{
    public function index(): Response
    {
        $cinemas = Cinema::query()
            ->with([
                'studios' => fn ($query) => $query
                    ->withCount(['showtimes', 'seats'])
                    ->with('seats')
                    ->orderBy('name'),
            ])
            ->orderBy('name')
            ->get()
            ->map(function (Cinema $cinema): array {
                return [
                    'id' => $cinema->id,
                    'name' => $cinema->name,
                    'slug' => $cinema->slug,
                    'city' => $cinema->city,
                    'address' => $cinema->address,
                    'timezone' => $cinema->timezone,
                    'is_active' => $cinema->is_active,
                    'studios' => $cinema->studios->map(function (Studio $studio): array {
                        $showtimesCount = (int) ($studio->getAttribute('showtimes_count') ?? 0);
                        $seatsCount = (int) ($studio->getAttribute('seats_count') ?? 0);

                        return [
                            'id' => $studio->id,
                            'cinema_id' => $studio->cinema_id,
                            'name' => $studio->name,
                            'regular_rows' => $studio->regular_rows,
                            'r1_seats_per_side' => $studio->r1_seats_per_side,
                            'regular_seats_per_side' => $studio->regular_seats_per_side,
                            'vip_seats_per_side' => $studio->vip_seats_per_side,
                            'total_seats' => $studio->total_seats,
                            'is_active' => $studio->is_active,
                            'showtimes_count' => $showtimesCount,
                            'seats_count' => $seatsCount,
                            'has_locked_layout' => $showtimesCount > 0,
                            'seat_rows' => $this->formatSeatRows($studio->seats),
                        ];
                    })->values()->all(),
                ];
            })
            ->values()
            ->all();

        $pendingVerificationsCount = Booking::query()
            ->where('status', BookingStatus::WaitingVerification)
            ->count();

        return Inertia::render('admin/venues/Index', [
            'cinemas' => $cinemas,
            'timezones' => [
                'Asia/Jakarta',
                'Asia/Makassar',
                'Asia/Jayapura',
                'Asia/Singapore',
                'UTC',
            ],
            'pendingVerificationsCount' => $pendingVerificationsCount,
        ]);
    }

    public function store(StoreCinemaRequest $request): RedirectResponse
    {
        $validated = $request->validated();

        $cinema = Cinema::query()->create([
            'name' => $validated['name'],
            'slug' => $this->generateUniqueSlug((string) $validated['name']),
            'city' => $validated['city'],
            'address' => $validated['address'] ?? null,
            'timezone' => $validated['timezone'],
            'is_active' => (bool) $validated['is_active'],
        ]);

        return back()->with('success', "Lokasi bioskop {$cinema->name} berhasil ditambahkan.");
    }

    public function update(UpdateCinemaRequest $request, Cinema $cinema): RedirectResponse
    {
        $validated = $request->validated();
        $slug = $cinema->name !== $validated['name']
            ? $this->generateUniqueSlug((string) $validated['name'], $cinema->id)
            : $cinema->slug;

        $cinema->update([
            'name' => $validated['name'],
            'slug' => $slug,
            'city' => $validated['city'],
            'address' => $validated['address'] ?? null,
            'timezone' => $validated['timezone'],
            'is_active' => (bool) $validated['is_active'],
        ]);

        return back()->with('success', "Lokasi bioskop {$cinema->name} berhasil diperbarui.");
    }

    public function destroy(Cinema $cinema): RedirectResponse
    {
        if ($cinema->studios()->whereHas('showtimes')->exists()) {
            $message = 'Lokasi bioskop tidak dapat dihapus karena masih memiliki studio dengan jadwal tayang.';

            return back()
                ->with('error', $message)
                ->withErrors(['cinema' => $message]);
        }

        $cinemaName = $cinema->name;
        $cinema->delete();

        return back()->with('success', "Lokasi bioskop {$cinemaName} berhasil dihapus.");
    }

    private function generateUniqueSlug(string $name, ?int $ignoreCinemaId = null): string
    {
        $baseSlug = Str::slug($name);
        $baseSlug = $baseSlug !== '' ? Str::limit($baseSlug, 120, '') : 'cinema';
        $candidate = $baseSlug;
        $suffix = 2;

        while (
            Cinema::query()
                ->where('slug', $candidate)
                ->when($ignoreCinemaId !== null, fn ($query) => $query->whereKeyNot($ignoreCinemaId))
                ->exists()
        ) {
            $candidate = "{$baseSlug}-{$suffix}";
            $suffix++;
        }

        return $candidate;
    }

    /**
     * @param  Collection<int, Seat>  $seats
     * @return array<int, array<string, mixed>>
     */
    private function formatSeatRows(Collection $seats): array
    {
        return $seats
            ->groupBy('row_order')
            ->sortKeys()
            ->map(function (Collection $rowSeats): array {
                /** @var Seat $firstSeat */
                $firstSeat = $rowSeats->first();
                $ordered = $rowSeats->sortBy('display_order')->values();

                $mapSeat = static fn (Seat $seat): array => [
                    'seat_id' => $seat->id,
                    'id' => $seat->seat_code,
                    'row' => $seat->row_label,
                    'number' => $seat->seat_number,
                    'state' => 'available',
                    'vip' => $seat->seat_type === SeatType::Vip,
                    'price' => 0,
                ];

                return [
                    'label' => $firstSeat->row_label,
                    'row_code' => $firstSeat->row_code,
                    'is_vip' => $firstSeat->seat_type === SeatType::Vip,
                    'is_inset' => $firstSeat->is_inset,
                    'has_walkway_after' => $firstSeat->row_order === 2,
                    'left' => $ordered
                        ->filter(fn (Seat $seat): bool => $seat->side->value === 'left')
                        ->map($mapSeat)
                        ->values()
                        ->all(),
                    'right' => $ordered
                        ->filter(fn (Seat $seat): bool => $seat->side->value === 'right')
                        ->map($mapSeat)
                        ->values()
                        ->all(),
                ];
            })
            ->values()
            ->all();
    }
}
