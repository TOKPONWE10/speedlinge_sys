<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class StockArticleResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'nom' => $this->nom,
            'quantite_actuelle' => $this->quantite_actuelle,
            'unite' => $this->unite,
            'seuil_alerte' => $this->seuil_alerte,
            'stock_bas' => $this->estBas(),
            'conso_quantite' => $this->conso_quantite,
            'conso_base' => $this->conso_base,
            'updated_at' => $this->updated_at?->toIso8601String(),
        ];
    }
}
