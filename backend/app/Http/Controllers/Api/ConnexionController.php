<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Resources\EmployeResource;
use App\Models\Employe;
use App\Models\JetonEmploye;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\RateLimiter;

class ConnexionController extends Controller
{
    private const ESSAIS_MAX = 5;

    /** Vérifie le code PIN de l'employé et ouvre une session sur cet appareil. */
    public function connexion(Request $request)
    {
        $donnees = $request->validate([
            'employe_id' => ['required', 'integer'],
            'pin' => ['nullable', 'string', 'max:10'],
        ]);

        $employe = Employe::where('actif', true)->find($donnees['employe_id']);
        if (! $employe) {
            return response()->json(['message' => 'Profil introuvable.'], 422);
        }

        $cle = "pin:{$employe->id}|{$request->ip()}";

        if (RateLimiter::tooManyAttempts($cle, self::ESSAIS_MAX)) {
            $secondes = RateLimiter::availableIn($cle);

            return response()->json(['message' => "Trop d'essais. Réessayez dans {$secondes} secondes."], 429);
        }

        if (! $employe->verifierPin($donnees['pin'] ?? null)) {
            RateLimiter::hit($cle, 60);
            $restants = RateLimiter::remaining($cle, self::ESSAIS_MAX);

            return response()->json([
                'message' => $restants > 0 ? "Code incorrect. Encore {$restants} essai(s)." : "Code incorrect. Patientez une minute.",
            ], 422);
        }

        RateLimiter::clear($cle);

        return [
            'jeton' => JetonEmploye::ouvrir($employe),
            'employe' => new EmployeResource($employe),
        ];
    }

    public function deconnexion(Request $request)
    {
        JetonEmploye::trouver($request->bearerToken())?->delete();

        return response()->noContent();
    }
}
