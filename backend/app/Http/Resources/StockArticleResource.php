<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class StockArticleResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        $signalement = $this->signalement;

        return [
            'id' => $this->id,
            'nom' => $this->nom,
            'signale' => $signalement !== null,
            'signale_le' => $signalement?->signale_le->toIso8601String(),
            'signale_par' => $signalement?->employe?->nom,
            'initiales' => $signalement?->employe?->initiales,
        ];
    }
}
