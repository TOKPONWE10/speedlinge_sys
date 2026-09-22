<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Client extends Model
{
    protected $fillable = ['nom', 'telephone', 'civilite'];

    public function commandes(): HasMany
    {
        return $this->hasMany(Commande::class);
    }

    /**
     * Garde uniquement les chiffres, retire l'indicatif du Bénin (229) et ajoute
     * le préfixe 01 aux anciens numéros à 8 chiffres, pour qu'un même numéro
     * saisi de plusieurs façons désigne le même client.
     */
    public static function normaliserTelephone(string $telephone): string
    {
        $chiffres = preg_replace('/\D/', '', $telephone);

        if (str_starts_with($chiffres, '00229')) {
            $chiffres = substr($chiffres, 5);
        } elseif (str_starts_with($chiffres, '229') && strlen($chiffres) > 10) {
            $chiffres = substr($chiffres, 3);
        }

        return strlen($chiffres) === 8 ? '01'.$chiffres : $chiffres;
    }
}
