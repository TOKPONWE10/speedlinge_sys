<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class EmployeResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'nom' => $this->nom,
            'initiales' => $this->initiales,
            'role' => $this->role,
            'a_un_pin' => $this->pin !== null,
            'actif' => $this->actif,
        ];
    }
}
