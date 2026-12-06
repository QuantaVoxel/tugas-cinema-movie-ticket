<?php

namespace Database\Seeders;

use App\Enums\UserRole;
use App\Models\User;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Hash;

class UserSeeder extends Seeder
{
    /**
     * Seed default admin and customer accounts.
     */
    public function run(): void
    {
        User::query()->updateOrCreate(
            ['email' => 'admin@cinematicket.test'],
            [
                'name' => 'Cinema Admin',
                'password' => Hash::make('password'),
                'role' => UserRole::Admin,
                'phone' => '081100000001',
                'email_verified_at' => now(),
            ],
        );

        User::query()->updateOrCreate(
            ['email' => 'customer@cinematicket.test'],
            [
                'name' => 'Demo Customer',
                'password' => Hash::make('password'),
                'role' => UserRole::Customer,
                'phone' => '081200000002',
                'email_verified_at' => now(),
            ],
        );
    }
}
