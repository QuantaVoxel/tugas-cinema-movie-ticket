<?php

namespace App\Enums;

enum SeatType: string
{
    case Regular = 'regular';
    case Vip = 'vip';

    public function label(): string
    {
        return match ($this) {
            self::Regular => 'Regular',
            self::Vip => 'VIP',
        };
    }
}
