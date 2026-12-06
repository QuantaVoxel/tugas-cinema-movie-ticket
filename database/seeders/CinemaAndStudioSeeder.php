<?php

namespace Database\Seeders;

use App\Actions\Admin\GenerateStudioSeatsAction;
use App\Models\Cinema;
use App\Models\Studio;
use App\Models\User;
use Illuminate\Database\Seeder;

class CinemaAndStudioSeeder extends Seeder
{
    /**
     * Seed cinema venues, studios, and seat templates.
     */
    public function run(GenerateStudioSeatsAction $generateSeats): void
    {
        $prospectMall = Cinema::query()->updateOrCreate(
            ['slug' => 'prospect-mall'],
            [
                'name' => 'Prospect Mall',
                'city' => 'Jakarta Selatan',
                'address' => 'Jl. Metro Pondok Indah Kav. 4, Jakarta Selatan',
                'timezone' => 'Asia/Jakarta',
                'is_active' => true,
            ],
        );

        $grandIndonesia = Cinema::query()->updateOrCreate(
            ['slug' => 'grand-indonesia'],
            [
                'name' => 'Grand Indonesia',
                'city' => 'Jakarta Pusat',
                'address' => 'Jl. M.H. Thamrin No. 1, Jakarta Pusat',
                'timezone' => 'Asia/Jakarta',
                'is_active' => true,
            ],
        );

        $studios = [
            [
                'cinema_id' => $prospectMall->id,
                'name' => 'Studio 1',
                'r1_seats_per_side' => 8,
                'regular_seats_per_side' => 9,
                'vip_seats_per_side' => 4,
                'total_seats' => 132,
            ],
            [
                'cinema_id' => $prospectMall->id,
                'name' => 'Studio 2',
                'r1_seats_per_side' => 9,
                'regular_seats_per_side' => 9,
                'vip_seats_per_side' => 4,
                'total_seats' => 134,
            ],
            [
                'cinema_id' => $grandIndonesia->id,
                'name' => 'Studio 1',
                'r1_seats_per_side' => 8,
                'regular_seats_per_side' => 9,
                'vip_seats_per_side' => 4,
                'total_seats' => 132,
            ],
        ];

        foreach ($studios as $studioData) {
            $studio = Studio::query()->updateOrCreate(
                [
                    'cinema_id' => $studioData['cinema_id'],
                    'name' => $studioData['name'],
                ],
                [
                    'regular_rows' => 7,
                    'r1_seats_per_side' => $studioData['r1_seats_per_side'],
                    'regular_seats_per_side' => $studioData['regular_seats_per_side'],
                    'vip_seats_per_side' => $studioData['vip_seats_per_side'],
                    'total_seats' => $studioData['total_seats'],
                    'is_active' => true,
                ],
            );

            $generateSeats->handle($studio);
        }

        User::query()
            ->where('email', 'customer@cinematicket.test')
            ->whereNull('default_cinema_id')
            ->update(['default_cinema_id' => $prospectMall->id]);
    }
}
