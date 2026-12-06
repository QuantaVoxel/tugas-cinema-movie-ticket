<?php

namespace App\Http\Requests\Admin;

use App\Models\Showtime;

class UpdateShowtimeRequest extends StoreShowtimeRequest
{
    protected function showtimeToUpdate(): ?Showtime
    {
        $showtime = $this->route('showtime');

        return $showtime instanceof Showtime ? $showtime : null;
    }
}
