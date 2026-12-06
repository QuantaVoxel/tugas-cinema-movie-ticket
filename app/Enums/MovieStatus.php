<?php

namespace App\Enums;

enum MovieStatus: string
{
    case Draft = 'draft';
    case NowPlaying = 'now_playing';
    case ComingSoon = 'coming_soon';
    case Archived = 'archived';

    public function label(): string
    {
        return match ($this) {
            self::Draft => 'Draft',
            self::NowPlaying => 'Now Playing',
            self::ComingSoon => 'Coming Soon',
            self::Archived => 'Archived',
        };
    }
}
