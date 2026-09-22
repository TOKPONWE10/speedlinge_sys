<?php

namespace App\Http\Middleware;

use App\Models\JetonEmploye;
use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

/**
 * Identifie l'employé grâce au jeton de session obtenu après saisie de son code PIN
 * (en-tête « Authorization: Bearer … »).
 */
class IdentifierEmploye
{
    public function handle(Request $request, Closure $next): Response
    {
        $session = JetonEmploye::trouver($request->bearerToken());

        if (! $session || ! $session->employe?->actif || $session->estExpire()) {
            $session?->delete();

            return response()->json(['message' => 'Session expirée. Reconnectez-vous avec votre code.'], 401);
        }

        // Mise à jour de l'activité au plus toutes les 5 minutes (le polling interroge toutes les 4 s).
        if ($session->derniere_activite->lt(now()->subMinutes(5))) {
            $session->update(['derniere_activite' => now()]);
        }

        $request->attributes->set('employe', $session->employe);

        return $next($request);
    }
}
