<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class StockMouvement extends Model
{
    public $timestamps = false;

    protected $fillable = ['stock_article_id', 'type', 'quantite', 'employe_id', 'commande_id', 'date'];

    protected $casts = [
        'quantite' => 'float',
        'date' => 'datetime',
    ];

    public function article(): BelongsTo
    {
        return $this->belongsTo(StockArticle::class, 'stock_article_id');
    }

    public function commande(): BelongsTo
    {
        return $this->belongsTo(Commande::class);
    }

    public function employe(): BelongsTo
    {
        return $this->belongsTo(Employe::class)->withTrashed();
    }
}
