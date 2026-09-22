<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;

class StockArticle extends Model
{
    protected $fillable = ['nom', 'quantite_actuelle', 'unite', 'seuil_alerte', 'conso_quantite', 'conso_base'];

    protected $casts = [
        'quantite_actuelle' => 'float',
        'seuil_alerte' => 'float',
        'conso_quantite' => 'float',
    ];

    public function mouvements(): HasMany
    {
        return $this->hasMany(StockMouvement::class)->orderByDesc('date')->orderByDesc('id');
    }

    public function estBas(): bool
    {
        return $this->quantite_actuelle < $this->seuil_alerte;
    }

    public function scopeBas($query)
    {
        return $query->whereColumn('quantite_actuelle', '<', 'seuil_alerte');
    }
}
