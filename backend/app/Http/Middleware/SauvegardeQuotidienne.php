<?php

namespace App\Http\Middleware;

use App\Services\Sauvegarde;
use Closure;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Log;
use Symfony\Component\HttpFoundation\Response;

/**
 * Déclenche la sauvegarde quotidienne, une fois la réponse envoyée
 * (personne n'attend devant son écran). Aucun réglage Windows n'est nécessaire.
 */
class SauvegardeQuotidienne
{
    public function __construct(private Sauvegarde $sauvegarde) {}

    public function handle(Request $request, Closure $next): Response
    {
        return $next($request);
    }

    public function terminate(Request $request, Response $response): void
    {
        if (app()->environment('testing') || ! $this->sauvegarde->estNecessaire()) {
            return;
        }

        try {
            $this->sauvegarde->executer();
        } catch (\Throwable $e) {
            // Une sauvegarde impossible ne doit jamais bloquer la boutique : l'alerte du tableau de bord prendra le relais.
            Log::error('Sauvegarde automatique impossible : '.$e->getMessage());
        }
    }
}
