<?php

namespace App\Http\Requests\Admin;

use App\Models\Studio;

class UpdateStudioRequest extends StoreStudioRequest
{
    protected function studioToUpdate(): ?Studio
    {
        $studio = $this->route('studio');

        return $studio instanceof Studio ? $studio : null;
    }
}
