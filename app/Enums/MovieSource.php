<?php

namespace App\Enums;

enum MovieSource: string
{
    case KinoCheck = 'kinocheck';
    case Manual = 'manual';

    public function label(): string
    {
        return match ($this) {
            self::KinoCheck => 'KinoCheck',
            self::Manual => 'Manual',
        };
    }
}
