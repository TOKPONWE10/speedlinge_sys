<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class StockSignalement extends Model
{
    public $timestamps = false;

    protected $fillable = ['employe_id', 'signale_le', 'regle_le', 'regle_par'];

    protected $casts = [
        'signale_le' => 'datetime',
        'regle_le' => 'datetime',
    ];

    public function article(): BelongsTo
    {
        return $this->belongsTo(StockArticle::class, 'stock_article_id');
    }

    /** Qui a signalé que le produit se terminait. */
    public function employe(): BelongsTo
    {
        return $this->belongsTo(Employe::class)->withTrashed();
    }

    /** Qui a racheté le produit et clôturé le signalement. */
    public function regleur(): BelongsTo
    {
        return $this->belongsTo(Employe::class, 'regle_par')->withTrashed();
    }
}
