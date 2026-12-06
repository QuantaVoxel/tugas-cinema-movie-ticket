<?php

namespace App\Http\Requests\Admin;

use App\Models\Movie;

class UpdateMovieRequest extends StoreMovieRequest
{
    protected function movie(): ?Movie
    {
        $routeMovie = $this->route('movie');

        return $routeMovie instanceof Movie ? $routeMovie : null;
    }
}
