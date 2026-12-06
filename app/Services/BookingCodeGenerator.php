<?php

namespace App\Services;

use App\Models\Booking;
use Carbon\CarbonInterface;
use RuntimeException;

class BookingCodeGenerator
{
    private const string ALPHABET = '23456789ABCDEFGHJKLMNPQRSTUVWXYZ';

    public function generateBookingCode(?CarbonInterface $date = null): string
    {
        return $this->generateUniqueCode('CT', 'booking_code', $date);
    }

    public function generateETicketCode(?CarbonInterface $date = null): string
    {
        return $this->generateUniqueCode('ETK', 'eticket_code', $date);
    }

    private function generateUniqueCode(string $prefix, string $column, ?CarbonInterface $date = null): string
    {
        $dateSegment = ($date ?? now())->format('Ymd');

        for ($attempt = 0; $attempt < 20; $attempt++) {
            $candidate = sprintf('%s-%s-%s', $prefix, $dateSegment, $this->randomSegment(4));

            if (! Booking::query()->where($column, $candidate)->exists()) {
                return $candidate;
            }
        }

        throw new RuntimeException("Unable to generate unique {$column} after multiple attempts.");
    }

    private function randomSegment(int $length): string
    {
        $maxIndex = strlen(self::ALPHABET) - 1;
        $segment = '';

        for ($i = 0; $i < $length; $i++) {
            $segment .= self::ALPHABET[random_int(0, $maxIndex)];
        }

        return $segment;
    }
}
