<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Support\Str;

/** Session d'un employé sur un appareil, ouverte après saisie de son code PIN. */
class JetonEmploye extends Model
{
    public const DUREE_JOURS = 30;

    const UPDATED_AT = null;

    protected $table = 'jetons_employes';

    protected $fillable = ['employe_id', 'jeton', 'derniere_activite'];

    protected $casts = ['derniere_activite' => 'datetime'];

    public function employe(): BelongsTo
    {
        return $this->belongsTo(Employe::class);
    }

    /** Crée une session et renvoie le jeton en clair (seule son empreinte est stockée). */
    public static function ouvrir(Employe $employe): string
    {
        $jeton = Str::random(48);
        $employe->jetons()->create(['jeton' => hash('sha256', $jeton), 'derniere_activite' => now()]);

        return $jeton;
    }

    public static function trouver(?string $jeton): ?self
    {
        return $jeton ? static::with('employe')->where('jeton', hash('sha256', $jeton))->first() : null;
    }

    public function estExpire(): bool
    {
        return $this->derniere_activite->lt(now()->subDays(self::DUREE_JOURS));
    }
}
