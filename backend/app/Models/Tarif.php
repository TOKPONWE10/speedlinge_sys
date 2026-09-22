<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class Tarif extends Model
{
    protected $fillable = [
        'categorie', 'libelle', 'groupe', 'prix_unitaire', 'calcul', 'pieces_max', 'ordre', 'actif',
    ];

    protected $casts = [
        'prix_unitaire' => 'integer',
        'pieces_max' => 'integer',
        'actif' => 'boolean',
    ];

    /** Au-delà de `pieces_max` pièces, le prix du forfait n'est pas fixé : l'accueil le saisit. */
    public function prixLibre(int $quantite): bool
    {
        return $this->calcul === 'forfait' && $this->pieces_max !== null && $quantite > $this->pieces_max;
    }

    /** Montant d'une ligne : prix × quantité, ou prix unique pour un forfait. */
    public function montant(int $quantite, int $prix): int
    {
        return $this->calcul === 'forfait' ? $prix : $quantite * $prix;
    }
}
