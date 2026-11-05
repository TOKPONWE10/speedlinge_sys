<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\Relations\HasOne;

class StockArticle extends Model
{
    protected $fillable = ['nom'];

    public function signalements(): HasMany
    {
        return $this->hasMany(StockSignalement::class)->orderByDesc('signale_le')->orderByDesc('id');
    }

    /** Le signalement en attente de rachat, s'il y en a un. */
    public function signalement(): HasOne
    {
        return $this->hasOne(StockSignalement::class)->whereNull('regle_le')->latestOfMany();
    }

    public function estSignale(): bool
    {
        return $this->signalement !== null;
    }

    public function scopeSignales($query)
    {
        return $query->whereHas('signalements', fn ($q) => $q->whereNull('regle_le'));
    }
}
