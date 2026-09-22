<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

/**
 * Économie de données mobiles : l'application interroge le serveur toutes les 4 secondes.
 * Quand rien n'a changé depuis la dernière fois, on renvoie « 304 Non modifié » (quelques
 * centaines d'octets) au lieu de renvoyer toute la liste des commandes.
 */
class ReponseInchangee
{
    public function handle(Request $request, Closure $next): Response
    {
        $reponse = $next($request);

        if (! $request->isMethod('GET') || $reponse->getStatusCode() !== 200) {
            return $reponse;
        }

        $contenu = $reponse->getContent();

        if (! is_string($contenu) || $contenu === '') {
            return $reponse;
        }

        // « no-cache » : le navigateur revalide à chaque fois, mais ne retélécharge
        // la réponse que si son empreinte a changé.
        $reponse->setEtag(md5($contenu));
        $reponse->headers->addCacheControlDirective('no-cache');
        $reponse->setPrivate();
        $reponse->isNotModified($request);

        return $reponse;
    }
}
