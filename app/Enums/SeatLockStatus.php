<?php

namespace App\Enums;

enum SeatLockStatus: string
{
    case Reserved = 'reserved';
    case Buyout = 'buyout';
    case Released = 'released';

    public function label(): string
    {
        return match ($this) {
            self::Reserved => 'Reserved',
            self::Buyout => 'Buyout',
            self::Released => 'Released',
        };
    }
}
