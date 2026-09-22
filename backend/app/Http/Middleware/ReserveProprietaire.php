<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

/** Écrans de gestion (statistiques, paramètres) réservés au propriétaire. */
class ReserveProprietaire
{
    public function handle(Request $request, Closure $next): Response
    {
        if (! $request->attributes->get('employe')?->estProprietaire()) {
            return response()->json(['message' => 'Action réservée au propriétaire.'], 403);
        }

        return $next($request);
    }
}
