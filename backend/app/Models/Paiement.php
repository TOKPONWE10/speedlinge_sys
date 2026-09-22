<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class Paiement extends Model
{
    public const MODES = ['cash', 'mtn_momo', 'moov_money'];

    public const STATUTS = ['paye', 'acompte', 'en_attente'];

    public $timestamps = false;

    protected $fillable = ['commande_id', 'employe_id', 'mode', 'statut', 'montant_paye', 'date_paiement'];

    protected $casts = [
        'montant_paye' => 'integer',
        'date_paiement' => 'datetime',
    ];

    public function commande(): BelongsTo
    {
        return $this->belongsTo(Commande::class);
    }

    public function employe(): BelongsTo
    {
        return $this->belongsTo(Employe::class)->withTrashed();
    }
}
