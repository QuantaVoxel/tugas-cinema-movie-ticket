<?php

namespace App\Console\Commands;

use App\Actions\Booking\ExpirePendingBookingsAction;
use Illuminate\Console\Command;

class ExpirePendingBookingsCommand extends Command
{
    /**
     * The name and signature of the console command.
     *
     * @var string
     */
    protected $signature = 'bookings:expire-pending';

    /**
     * The console command description.
     *
     * @var string
     */
    protected $description = 'Expire unpaid pending bookings past their hold deadline and release locked seats';

    /**
     * Execute the console command.
     */
    public function handle(ExpirePendingBookingsAction $expirePendingBookings): int
    {
        $expiredCount = $expirePendingBookings->handle();

        $this->info("Expired {$expiredCount} pending booking(s).");

        return self::SUCCESS;
    }
}
