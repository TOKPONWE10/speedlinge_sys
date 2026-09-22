<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class CommandeArticle extends Model
{
    public $timestamps = false;

    protected $fillable = ['categorie', 'quantite', 'prix_unitaire', 'sous_total'];

    protected $casts = [
        'quantite' => 'integer',
        'prix_unitaire' => 'integer',
        'sous_total' => 'integer',
    ];

    public function commande(): BelongsTo
    {
        return $this->belongsTo(Commande::class);
    }
}
