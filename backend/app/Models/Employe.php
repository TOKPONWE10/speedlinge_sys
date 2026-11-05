<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\SoftDeletes;
use Illuminate\Support\Facades\Hash;

class Employe extends Model
{
    use SoftDeletes;

    protected $fillable = ['nom', 'initiales', 'role', 'pin', 'actif'];

    protected $hidden = ['pin'];

    protected $casts = [
        'actif' => 'boolean',
        'pin' => 'hashed',
    ];

    public function commandes(): HasMany
    {
        return $this->hasMany(Commande::class);
    }

    public function jetons(): HasMany
    {
        return $this->hasMany(JetonEmploye::class);
    }

    public function estProprietaire(): bool
    {
        return $this->role === 'owner';
    }

    /** Un profil sans code enregistré ne peut pas se connecter : le code est toujours exigé. */
    public function verifierPin(?string $pin): bool
    {
        return $this->pin !== null && $pin !== null && Hash::check($pin, $this->pin);
    }

    /** Calcule les initiales à partir du nom ("Koffi Dossou" → "KD"). */
    public static function initialesDepuis(string $nom): string
    {
        $mots = preg_split('/\s+/', trim($nom)) ?: [];
        $initiales = collect($mots)->take(2)->map(fn ($m) => mb_substr($m, 0, 1))->implode('');

        return mb_strtoupper($initiales);
    }
}
