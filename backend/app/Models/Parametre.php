<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class Parametre extends Model
{
    protected $primaryKey = 'cle';

    public $incrementing = false;

    protected $keyType = 'string';

    protected $fillable = ['cle', 'valeur'];

    /** Valeurs par défaut : celles du fichier .env (config/speedlinge.php) puis de la fidélité. */
    public static function defauts(): array
    {
        return [
            'heure_retrait' => config('speedlinge.heure_retrait'),
            'momo_code' => config('speedlinge.momo_code'),
            'momo_beneficiaire' => config('speedlinge.momo_beneficiaire'),
            'signature' => config('speedlinge.signature'),
            'dossier_sauvegarde' => config('speedlinge.dossier_sauvegarde'),
            'fidelite_active' => true,
            'fidelite_nombre' => 10,
            'fidelite_remise' => 10,
        ];
    }

    /** Tous les réglages, avec les bons types. */
    public static function tous(): array
    {
        $enregistres = static::query()->pluck('valeur', 'cle')->all();
        $valeurs = array_merge(static::defauts(), array_intersect_key($enregistres, static::defauts()));

        return array_merge($valeurs, [
            'fidelite_active' => filter_var($valeurs['fidelite_active'], FILTER_VALIDATE_BOOLEAN),
            'fidelite_nombre' => (int) $valeurs['fidelite_nombre'],
            'fidelite_remise' => (int) $valeurs['fidelite_remise'],
        ]);
    }

    public static function definir(array $valeurs): void
    {
        foreach (array_intersect_key($valeurs, static::defauts()) as $cle => $valeur) {
            static::updateOrCreate(['cle' => $cle], ['valeur' => is_bool($valeur) ? ($valeur ? '1' : '0') : (string) $valeur]);
        }
    }
}
