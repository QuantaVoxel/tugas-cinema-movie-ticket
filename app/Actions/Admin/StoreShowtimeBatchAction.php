<?php

namespace App\Actions\Admin;

use App\Enums\ShowtimeStatus;
use App\Models\Movie;
use App\Models\Showtime;
use App\Models\Studio;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

class StoreShowtimeBatchAction
{
    public function __construct(
        private readonly BuildShowtimeBatchPreviewAction $previewAction,
    ) {}

    /**
     * Persist batch showtimes atomically inside a studio-locked transaction.
     *
     * @param  array<string, mixed>  $validated
     * @return array{created_count: int, skipped_count: int, total_count: int}
     */
    public function handle(array $validated): array
    {
        return DB::transaction(function () use ($validated): array {
            $movie = Movie::query()->findOrFail((int) $validated['movie_id']);
            $studio = Studio::query()
                ->with('cinema')
                ->whereKey((int) $validated['studio_id'])
                ->lockForUpdate()
                ->firstOrFail();

            $plan = $this->previewAction->buildPlan($movie, $studio, $validated);
            $summary = $plan['summary'];
            $skipConflicts = (bool) ($validated['skip_conflicts'] ?? false);
            $unvalidCount = $summary['conflict_count'] + $summary['past_count'];

            if (! $skipConflicts && $unvalidCount > 0) {
                throw ValidationException::withMessages([
                    'batch' => sprintf(
                        'Terdapat %d slot yang bentrok atau sudah lewat. Perbaiki rentang jadwal atau aktifkan opsi lewati slot bermasalah.',
                        $unvalidCount,
                    ),
                ]);
            }

            $validSlots = array_values(array_filter(
                $plan['slots'],
                static fn (array $slot): bool => $slot['status_check'] === 'valid',
            ));

            if ($validSlots === []) {
                throw ValidationException::withMessages([
                    'batch' => 'Tidak ada slot jadwal valid yang dapat disimpan dari konfigurasi ini.',
                ]);
            }

            $status = ShowtimeStatus::tryFrom((string) ($validated['status'] ?? ShowtimeStatus::Active->value))
                ?? ShowtimeStatus::Active;
            $regularPrice = (int) $validated['regular_price'];
            $vipPrice = (int) $validated['vip_price'];

            foreach ($validSlots as $slot) {
                Showtime::query()->create([
                    'movie_id' => $movie->id,
                    'studio_id' => $studio->id,
                    'show_date' => $slot['show_date'],
                    'starts_at' => $slot['starts_at'],
                    'ends_at' => $slot['ends_at'],
                    'regular_price' => $regularPrice,
                    'vip_price' => $vipPrice,
                    'status' => $status,
                ]);
            }

            return [
                'created_count' => count($validSlots),
                'skipped_count' => $unvalidCount,
                'total_count' => $summary['total'],
            ];
        });
    }
}
