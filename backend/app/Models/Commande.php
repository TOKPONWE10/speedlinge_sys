<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Commande extends Model
{
    public const STATUTS = ['depose', 'lavage', 'pret', 'retire'];

    protected $fillable = ['numero', 'client_id', 'employe_id', 'statut', 'formule', 'livraison', 'note', 'total_montant', 'remise'];

    protected $casts = [
        'livraison' => 'boolean',
        'total_montant' => 'integer',
        'remise' => 'integer',
    ];

    public function client(): BelongsTo
    {
        return $this->belongsTo(Client::class);
    }

    public function employe(): BelongsTo
    {
        return $this->belongsTo(Employe::class)->withTrashed();
    }

    public function articles(): HasMany
    {
        return $this->hasMany(CommandeArticle::class);
    }

    public function paiements(): HasMany
    {
        return $this->hasMany(Paiement::class)->orderBy('date_paiement');
    }

    /** Numéro suivant au format SPL-0001. À appeler dans une transaction. */
    public static function prochainNumero(): string
    {
        $dernier = static::query()->orderByDesc('id')->value('numero');
        $n = $dernier ? ((int) substr($dernier, 4)) + 1 : 1;

        return 'SPL-'.str_pad((string) $n, 4, '0', STR_PAD_LEFT);
    }

    public function statutSuivant(): ?string
    {
        $i = array_search($this->statut, self::STATUTS, true);

        return self::STATUTS[$i + 1] ?? null;
    }

    public function montantPaye(): int
    {
        return (int) $this->paiements->sum('montant_paye');
    }

    public function resteAPayer(): int
    {
        return max(0, $this->total_montant - $this->montantPaye());
    }

    /** Statut de paiement global, déduit de la somme des paiements. */
    public function statutPaiement(): string
    {
        $paye = $this->montantPaye();

        if ($paye >= $this->total_montant) {
            return 'paye';
        }

        return $paye > 0 ? 'acompte' : 'en_attente';
    }
}
